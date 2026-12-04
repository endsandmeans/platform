-- Suppression persists across amendments. The supplied public ID identifies the original decision target.
CREATE TABLE core.suppression_event (
    dataset core.dataset NOT NULL, kind text NOT NULL CHECK(kind IN ('assertion','attribute','entity','source')),
    target_id uuid NOT NULL, family uuid NOT NULL, revision integer NOT NULL,
    action text NOT NULL CHECK(action IN ('suppress','release')),
    reason text NOT NULL CHECK(reason IN ('correction','privacy','legal','terms_change','error')),
    explanation text NOT NULL CHECK(btrim(explanation)<>''), decided_by text NOT NULL CHECK(btrim(decided_by)<>''),
    decided_at timestamptz NOT NULL DEFAULT clock_timestamp(), show_notice boolean NOT NULL DEFAULT false,
    CHECK(action='suppress' OR NOT show_notice), PRIMARY KEY(dataset,kind,family,revision)
);
CREATE UNIQUE INDEX entity_attribute_public_id ON core.entity_attribute(dataset,
    core.attribute_reference(entity_id,attribute,series,source_id,locator));
CREATE FUNCTION core.validate_suppression() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE prior core.suppression_event;
BEGIN
    CASE NEW.kind
    WHEN 'assertion' THEN SELECT claim_key INTO STRICT NEW.family FROM core.assertion WHERE (dataset,id)=(NEW.dataset,NEW.target_id);
    WHEN 'entity' THEN SELECT id INTO STRICT NEW.family FROM core.entity WHERE (dataset,id)=(NEW.dataset,NEW.target_id);
    WHEN 'source' THEN SELECT md5(jsonb_build_array(publisher,source_key)::text)::uuid INTO STRICT NEW.family FROM core.source_record
        WHERE (dataset,id)=(NEW.dataset,NEW.target_id);
    WHEN 'attribute' THEN SELECT md5(jsonb_build_array(entity_id,attribute,series)::text)::uuid INTO STRICT NEW.family FROM core.entity_attribute
        WHERE dataset=NEW.dataset AND core.attribute_reference(entity_id,attribute,series,source_id,locator)=NEW.target_id;
    ELSE RAISE EXCEPTION 'Unknown suppression target';
    END CASE;
    PERFORM pg_advisory_xact_lock(hashtextextended(NEW.dataset::text||NEW.kind||NEW.family::text,2));
    SELECT * INTO prior FROM core.suppression_event WHERE (dataset,kind,family)=(NEW.dataset,NEW.kind,NEW.family)
        ORDER BY revision DESC LIMIT 1;
    IF (prior.action IS NULL AND NEW.action='release') OR prior.action=NEW.action THEN
        RAISE EXCEPTION 'Suppression requires a change of state';
    END IF;
    NEW.revision:=coalesce(prior.revision,0)+1;
    NEW.decided_at:=clock_timestamp();
    RETURN NEW;
END $$;
CREATE TRIGGER validate_suppression BEFORE INSERT ON core.suppression_event FOR EACH ROW EXECUTE FUNCTION core.validate_suppression();
CREATE TRIGGER retain_suppression BEFORE UPDATE OR DELETE ON core.suppression_event FOR EACH ROW EXECUTE FUNCTION core.immutable();
CREATE VIEW core.active_suppression AS SELECT * FROM (
    SELECT DISTINCT ON(dataset,kind,family) * FROM core.suppression_event ORDER BY dataset,kind,family,revision DESC
) latest WHERE action='suppress';
CREATE VIEW core.suppressed_assertion AS
SELECT a.dataset,a.id,s.show_notice FROM core.active_suppression s JOIN core.assertion a
    ON (a.dataset,a.claim_key)=(s.dataset,s.family) WHERE s.kind='assertion';
CREATE VIEW core.suppressed_attribute AS
SELECT a.dataset,a.id,a.entity_id,a.attribute,a.source_id,a.locator,s.show_notice
FROM core.active_suppression s JOIN core.entity_attribute original ON original.dataset=s.dataset
    AND core.attribute_reference(original.entity_id,original.attribute,original.series,original.source_id,original.locator)=s.target_id
JOIN core.entity_attribute a ON (a.dataset,a.entity_id,a.attribute,a.series)=(original.dataset,original.entity_id,original.attribute,original.series)
WHERE s.kind='attribute';
CREATE VIEW core.suppressed_source AS
SELECT v.dataset,v.id,s.show_notice FROM core.active_suppression s JOIN core.source_record original
    ON (original.dataset,original.id)=(s.dataset,s.target_id)
JOIN core.source_record v ON (v.dataset,v.publisher,v.source_key)=(original.dataset,original.publisher,original.source_key)
WHERE s.kind='source';
CREATE VIEW core.hidden_source AS
WITH hidden_entities AS (
    SELECT dataset,target_id AS id FROM core.active_suppression WHERE kind='entity' AND dataset='public_record'
), private_claims AS (
    SELECT dataset,id FROM core.suppressed_assertion WHERE dataset='public_record'
    UNION SELECT a.dataset,a.id FROM hidden_entities e JOIN core.assertion a
        ON a.dataset=e.dataset AND (a.subject=e.id OR a.object=e.id)
)
SELECT dataset,id FROM core.suppressed_source
-- Official records retain publisher identifiers and links to their original subject or transaction.
-- Withhold the supporting single-record documents when any of those fields could reconstruct the target.
UNION SELECT a.dataset,a.source_id FROM core.suppressed_attribute a WHERE a.dataset='public_record'
UNION SELECT x.dataset,x.source_id FROM hidden_entities e JOIN core.entity_source x ON (x.dataset,x.entity_id)=(e.dataset,e.id)
UNION SELECT a.dataset,a.source_id FROM private_claims e JOIN core.assertion a USING(dataset,id)
UNION SELECT c.dataset,c.source_id FROM private_claims e JOIN core.citation c ON (c.dataset,c.assertion_id)=(e.dataset,e.id);
