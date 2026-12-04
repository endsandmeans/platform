CREATE TABLE core.identifier_scheme (
    namespace text NOT NULL, publisher text NOT NULL, field text NOT NULL,
    format text NOT NULL, PRIMARY KEY(publisher,field)
);
INSERT INTO core.identifier_scheme VALUES
    ('FEC committee ID','Federal Election Commission','CMTE_ID','^C[0-9]{8}$'),
    ('IRS EIN','Internal Revenue Service','EIN','^[0-9]{9}$'),
    ('Fictional registration ID','Fixture register','fixture_registration_id','^FX-[0-9]+$');

-- Separate source observations may report one identifier for different local entities.
-- A name, a numerical substring, or the same value in another namespace cannot qualify.
CREATE VIEW core.identifier_evidence AS
SELECT a.dataset,a.id AS attribute_id,a.entity_id,a.source_id,a.locator,n.namespace,a.value AS identifier
FROM core.entity_attribute a JOIN core.entity e ON (e.dataset,e.id)=(a.dataset,a.entity_id)
JOIN core.source_record s ON (s.dataset,s.id)=(a.dataset,a.source_id)
JOIN core.entity_source link ON (link.dataset,link.entity_id,link.source_id)=(a.dataset,a.entity_id,a.source_id)
JOIN core.identifier_scheme n ON (n.publisher,n.field)=(s.publisher,a.locator)
JOIN core.latest_attribute_review r ON (r.dataset,r.attribute_id)=(a.dataset,a.id)
WHERE e.kind='organization' AND a.attribute='registration_detail' AND a.classification='documented' AND s.source_kind='primary'
    AND r.decision='accept' AND s.original->>n.field=a.value AND a.value ~ n.format;
CREATE TABLE core.entity_match_candidate (
    dataset core.dataset NOT NULL, id uuid NOT NULL DEFAULT gen_random_uuid(),
    left_attribute uuid NOT NULL, right_attribute uuid NOT NULL, left_entity uuid NOT NULL, right_entity uuid NOT NULL,
    namespace text NOT NULL, identifier text NOT NULL, method text NOT NULL DEFAULT 'exact-source-identifier',
    method_version integer NOT NULL DEFAULT 1, observed_at timestamptz NOT NULL DEFAULT clock_timestamp(),
    PRIMARY KEY(dataset,id), UNIQUE(dataset,left_attribute,right_attribute), CHECK(left_entity<right_entity),
    FOREIGN KEY(dataset,left_attribute) REFERENCES core.entity_attribute, FOREIGN KEY(dataset,right_attribute) REFERENCES core.entity_attribute,
    FOREIGN KEY(dataset,left_entity) REFERENCES core.entity, FOREIGN KEY(dataset,right_entity) REFERENCES core.entity,
    CHECK(method='exact-source-identifier' AND method_version=1)
);
CREATE FUNCTION core.check_match_candidate() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    IF NOT EXISTS (SELECT FROM core.identifier_evidence l JOIN core.identifier_evidence r USING(dataset,namespace,identifier)
        WHERE (l.dataset,l.attribute_id,r.attribute_id,l.entity_id,r.entity_id,l.namespace,l.identifier)=
              (NEW.dataset,NEW.left_attribute,NEW.right_attribute,NEW.left_entity,NEW.right_entity,NEW.namespace,NEW.identifier)
        AND (l.source_id,l.locator) IS DISTINCT FROM (r.source_id,r.locator)) THEN
        RAISE EXCEPTION 'Matching requires two independently cited exact identifiers in one namespace';
    END IF;
    RETURN NEW;
END $$;
CREATE TRIGGER valid_match_candidate BEFORE INSERT ON core.entity_match_candidate FOR EACH ROW EXECUTE FUNCTION core.check_match_candidate();
CREATE TRIGGER retain_match_candidate BEFORE UPDATE OR DELETE ON core.entity_match_candidate FOR EACH ROW EXECUTE FUNCTION core.immutable();

CREATE FUNCTION core.find_identifier_matches(ds core.dataset,observation uuid) RETURNS void LANGUAGE sql AS $$
    INSERT INTO core.entity_match_candidate(dataset,left_attribute,right_attribute,left_entity,right_entity,namespace,identifier)
    SELECT a.dataset,CASE WHEN a.entity_id<b.entity_id THEN a.attribute_id ELSE b.attribute_id END,
        CASE WHEN a.entity_id<b.entity_id THEN b.attribute_id ELSE a.attribute_id END,
        least(a.entity_id,b.entity_id),greatest(a.entity_id,b.entity_id),a.namespace,a.identifier
    FROM core.identifier_evidence a JOIN core.identifier_evidence b USING(dataset,namespace,identifier)
    WHERE (a.dataset,a.attribute_id)=(ds,observation) AND a.entity_id<>b.entity_id
      AND (a.source_id,a.locator) IS DISTINCT FROM (b.source_id,b.locator)
    ON CONFLICT DO NOTHING
$$;
CREATE FUNCTION core.reviewed_identifier_match() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE v core.entity_attribute;
BEGIN
    SELECT * INTO v FROM core.entity_attribute WHERE (dataset,id)=(NEW.dataset,NEW.attribute_id);
    IF v.attribute='registration_detail' THEN
        PERFORM pg_advisory_xact_lock(hashtextextended(v.dataset::text||v.value,3));
        PERFORM core.find_identifier_matches(NEW.dataset,NEW.attribute_id);
    END IF;
    RETURN NEW;
END $$;
CREATE TRIGGER check_reviewed_identifier AFTER INSERT ON core.claim_review FOR EACH ROW
    WHEN (NEW.attribute_id IS NOT NULL AND NEW.decision='accept') EXECUTE FUNCTION core.reviewed_identifier_match();

INSERT INTO core.entity_match_candidate(dataset,left_attribute,right_attribute,left_entity,right_entity,namespace,identifier)
SELECT l.dataset,l.attribute_id,r.attribute_id,l.entity_id,r.entity_id,l.namespace,l.identifier
FROM core.identifier_evidence l JOIN core.identifier_evidence r USING(dataset,namespace,identifier)
WHERE l.entity_id<r.entity_id AND (l.source_id,l.locator) IS DISTINCT FROM (r.source_id,r.locator);

CREATE TABLE core.entity_match_decision (
    dataset core.dataset NOT NULL,candidate_id uuid NOT NULL,revision integer NOT NULL,
    decision text NOT NULL CHECK(decision IN ('merge','split','reject')), survivor uuid,
    decided_by text NOT NULL CHECK(btrim(decided_by)<>''),basis text NOT NULL CHECK(btrim(basis)<>''),
    decided_at timestamptz NOT NULL DEFAULT clock_timestamp(),PRIMARY KEY(dataset,candidate_id,revision),
    FOREIGN KEY(dataset,candidate_id) REFERENCES core.entity_match_candidate,FOREIGN KEY(dataset,survivor) REFERENCES core.entity,
    CHECK((decision='reject')=(survivor IS NULL))
);
CREATE VIEW core.active_merge AS
SELECT d.dataset,c.id AS candidate_id,CASE WHEN d.survivor=c.left_entity THEN c.right_entity ELSE c.left_entity END AS origin,
    d.survivor,c.left_attribute,c.right_attribute FROM (
    SELECT DISTINCT ON(dataset,candidate_id) * FROM core.entity_match_decision ORDER BY dataset,candidate_id,revision DESC
) d JOIN core.entity_match_candidate c ON (c.dataset,c.id)=(d.dataset,d.candidate_id) WHERE d.decision='merge';
CREATE FUNCTION core.check_match_decision() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE c core.entity_match_candidate; prior core.entity_match_decision;
BEGIN
    -- Merges are editorial writes. Serialize group topology changes, including splits.
    PERFORM pg_advisory_xact_lock(21873012);
    SELECT * INTO STRICT c FROM core.entity_match_candidate WHERE (dataset,id)=(NEW.dataset,NEW.candidate_id);
    SELECT * INTO prior FROM core.entity_match_decision WHERE (dataset,candidate_id)=(NEW.dataset,NEW.candidate_id)
        ORDER BY revision DESC LIMIT 1;
    IF NEW.decision='merge' THEN
        IF NEW.survivor NOT IN (c.left_entity,c.right_entity) OR EXISTS (SELECT FROM core.active_merge m
            WHERE m.dataset=c.dataset AND m.origin IN (c.left_entity,c.right_entity)) THEN
            RAISE EXCEPTION 'Merge requires two current roots and one of them as survivor';
        END IF;
        IF (SELECT count(*) FROM core.identifier_evidence i WHERE i.dataset=c.dataset
            AND i.attribute_id IN (c.left_attribute,c.right_attribute))<>2 THEN RAISE EXCEPTION 'Identifier evidence no longer accepted'; END IF;
    ELSIF NEW.decision='split' THEN
        IF prior.decision IS DISTINCT FROM 'merge' OR NEW.survivor IS DISTINCT FROM prior.survivor THEN
            RAISE EXCEPTION 'Split requires the active merge and its survivor';
        END IF;
    ELSIF prior.decision IN ('reject','merge') THEN RAISE EXCEPTION 'Split an active merge before rejecting its match';
    END IF;
    NEW.revision:=coalesce(prior.revision,0)+1; NEW.decided_at:=clock_timestamp();
    RETURN NEW;
END $$;
CREATE TRIGGER valid_match_decision BEFORE INSERT ON core.entity_match_decision FOR EACH ROW EXECUTE FUNCTION core.check_match_decision();
CREATE TRIGGER retain_match_decision BEFORE UPDATE OR DELETE ON core.entity_match_decision FOR EACH ROW EXECUTE FUNCTION core.immutable();
