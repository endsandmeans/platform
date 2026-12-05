-- A decision targets exactly one immutable revision. An unreviewed revision stays private.
CREATE TABLE core.review_rule (
    name text NOT NULL, version integer NOT NULL CHECK(version>0), basis text NOT NULL CHECK(btrim(basis)<>''),
    PRIMARY KEY(name,version)
);
INSERT INTO core.review_rule VALUES
    ('legacy-review-state',1,'Initial decision preserves the immutable pre-migration review flag. The original reviewer was not recorded.'),
    ('organization-register',1,'Pinned organization register or filing index, eligible row, exact identifier, cited row locator.'),
    ('committee-transfer-match',1,'The latest checked release matched the electronic item, filer, recipient, filing, transaction, image and booking date.'),
    ('committee-transfer-retirement',1,'The assertion is outside the current checked committee-transfer sample.'),
    ('cited-attribute-extraction',1,'The extractor mapped the named field from a specific source version under its source-specific rule.'),
    ('typed-source-entry',1,'The locator identifies an entry in an authorized typed source field. Display also requires the source-specific publication checks.'),
    ('explicit-campaign-declaration',1,'A primary source explicitly names the campaign at the cited locator.'),
    ('synthetic-fixture',1,'The named fictional fixture version and locator are present in the demonstration dataset.');
CREATE TRIGGER retain_review_rule BEFORE UPDATE OR DELETE ON core.review_rule FOR EACH ROW EXECUTE FUNCTION core.immutable();

CREATE TABLE core.claim_review (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    dataset core.dataset NOT NULL, assertion_id uuid, attribute_id uuid, source_id uuid, entry_kind text, entry_locator text,
    decision text NOT NULL CHECK(decision IN ('accept','hold','reject')),
    rule_name text, rule_version integer, human_reviewer text,
    basis text NOT NULL CHECK(btrim(basis)<>''), decided_at timestamptz NOT NULL DEFAULT clock_timestamp(),
    FOREIGN KEY(dataset,source_id) REFERENCES core.source_record,
    CHECK ((source_id IS NULL AND entry_kind IS NULL AND entry_locator IS NULL) OR
        (source_id IS NOT NULL AND entry_kind IS NOT NULL AND entry_kind IN ('objective','event','beneficiary','declaration')
          AND entry_locator IS NOT NULL AND btrim(entry_locator)<>'')),
    FOREIGN KEY(dataset,assertion_id) REFERENCES core.assertion,
    FOREIGN KEY(dataset,attribute_id) REFERENCES core.entity_attribute,
    FOREIGN KEY(rule_name,rule_version) REFERENCES core.review_rule MATCH FULL,
    CHECK(num_nonnulls(assertion_id,attribute_id,source_id)=1),
    CHECK(num_nonnulls(rule_name,human_reviewer)=1 AND (human_reviewer IS NULL OR btrim(human_reviewer)<>''))
);
CREATE INDEX assertion_review_order ON core.claim_review(dataset,assertion_id,id DESC) WHERE assertion_id IS NOT NULL;
CREATE INDEX attribute_review_order ON core.claim_review(dataset,attribute_id,id DESC) WHERE attribute_id IS NOT NULL;
CREATE INDEX entry_review_order ON core.claim_review(dataset,source_id,entry_kind,entry_locator,id DESC) WHERE source_id IS NOT NULL;
CREATE TRIGGER retain_review BEFORE UPDATE OR DELETE ON core.claim_review FOR EACH ROW EXECUTE FUNCTION core.immutable();

INSERT INTO core.claim_review(dataset,assertion_id,decision,rule_name,rule_version,basis)
SELECT a.dataset,a.id,CASE WHEN a.reviewed THEN 'accept' ELSE 'hold' END,r.name,r.version,r.basis
FROM core.assertion a CROSS JOIN core.review_rule r WHERE r.name='legacy-review-state' AND r.version=1;
INSERT INTO core.claim_review(dataset,attribute_id,decision,rule_name,rule_version,basis)
SELECT a.dataset,a.id,CASE WHEN a.reviewed THEN 'accept' ELSE 'hold' END,r.name,r.version,r.basis
FROM core.entity_attribute a CROSS JOIN core.review_rule r WHERE r.name='legacy-review-state' AND r.version=1;

-- The application writer serializes decisions on the same revision before allocating event IDs.
CREATE FUNCTION core.record_review(ds core.dataset,claim uuid,attribute uuid,result text,rule text,version integer,
    person text DEFAULT NULL,reason text DEFAULT NULL,document uuid DEFAULT NULL,kind text DEFAULT NULL,locator text DEFAULT NULL) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
    PERFORM pg_advisory_xact_lock(hashtextextended(ds::text||coalesce(claim,attribute,document)::text,1));
    INSERT INTO core.claim_review(dataset,assertion_id,attribute_id,source_id,entry_kind,entry_locator,decision,rule_name,rule_version,human_reviewer,basis)
    VALUES(ds,claim,attribute,document,kind,locator,result,rule,version,person,coalesce(reason,(
        SELECT basis FROM core.review_rule r WHERE (r.name,r.version)=(rule,record_review.version))));
END $$;
CREATE VIEW core.latest_assertion_review AS
SELECT DISTINCT ON (dataset,assertion_id) * FROM core.claim_review WHERE assertion_id IS NOT NULL
ORDER BY dataset,assertion_id,id DESC;
CREATE VIEW core.latest_attribute_review AS
SELECT DISTINCT ON (dataset,attribute_id) * FROM core.claim_review WHERE attribute_id IS NOT NULL
ORDER BY dataset,attribute_id,id DESC;

CREATE OR REPLACE VIEW core.ranked_attributes AS
SELECT a.dataset,a.id,a.entity_id,a.attribute,a.series,a.revision,a.value,a.source_id,a.locator,a.classification,
    a.methodology,a.source_period,coalesce(r.decision='accept',false) AS reviewed,a.recorded_at,
    row_number() OVER(PARTITION BY a.dataset,a.entity_id,a.attribute,a.series
      ORDER BY a.source_period DESC,s.retrieved_at DESC,s.version DESC,a.revision DESC,a.id) AS position
FROM core.entity_attribute a JOIN core.source_record s ON (s.dataset,s.id)=(a.dataset,a.source_id)
LEFT JOIN core.latest_attribute_review r ON (r.dataset,r.attribute_id)=(a.dataset,a.id);

CREATE OR REPLACE VIEW api.relationship WITH (security_barrier=true) AS
WITH endpoints AS MATERIALIZED (SELECT dataset,id FROM api.entity),
     sources AS MATERIALIZED (SELECT dataset,id FROM api.source)
, eligible AS (SELECT a.dataset::text,a.id,a.claim_key,a.revision,a.subject,a.predicate,a.object,
       a.classification::text,a.statement,a.attribution,a.limitations,
       a.effective_from,a.effective_to,a.methodology,a.source_id,a.locator,
       EXISTS (SELECT FROM core.citation c JOIN sources cs ON cs.id=c.source_id
           WHERE (c.dataset,c.assertion_id)=(a.dataset,a.id) AND c.stance='challenges'
             AND cs.dataset=c.dataset::text) AS challenged,api.period_label(a.effective_from,a.partial_from) AS effective_start_period,
       api.period_label(a.effective_to,a.partial_to) AS effective_end_period,
       review.rule_name AS review_rule,review.rule_version,review.decided_at AS review_time,rule.basis AS review_rule_basis
FROM core.assertion a
JOIN core.latest_assertion_review review ON (review.dataset,review.assertion_id)=(a.dataset,a.id)
LEFT JOIN core.review_rule rule ON (rule.name,rule.version)=(review.rule_name,review.rule_version)
WHERE review.decision='accept' AND a.predicate NOT IN ('pursues','beneficiary_of','benefits_from','potentially_benefits_from','has_beneficiary','causes','caused_by','contributes_to_outcome') AND NOT EXISTS(SELECT FROM core.assertion later WHERE
    (later.dataset,later.claim_key)=(a.dataset,a.claim_key) AND later.revision>a.revision)
AND (a.dataset::text,a.subject) IN (SELECT dataset,id FROM endpoints)
AND (a.dataset::text,a.object) IN (SELECT dataset,id FROM endpoints)
AND (a.dataset::text,a.source_id) IN (SELECT dataset,id FROM sources))
SELECT e.dataset,e.id,e.claim_key,e.revision,e.subject,e.predicate,e.object,e.classification,e.statement,e.attribution,e.limitations,
       e.effective_from,e.effective_to,e.methodology,e.source_id,e.locator,e.challenged,e.effective_start_period,e.effective_end_period,
       api.period_precision(e.effective_start_period) AS effective_start_precision,
       api.period_precision(e.effective_end_period) AS effective_end_precision,
       coalesce(e.effective_start_period,e.effective_end_period,t.booking_period) AS filter_start_period,
       coalesce(e.effective_end_period,e.effective_start_period,t.booking_period) AS filter_end_period,
       e.review_rule,e.rule_version AS review_rule_version,e.review_time,e.review_rule_basis
FROM eligible e LEFT JOIN core.current_transfer_period t
    ON (t.dataset::text,t.assertion_id)=(e.dataset,e.id) AND NOT e.challenged;

CREATE FUNCTION core.record_entity_attribute(ds core.dataset,entity_key uuid,field text,series_key text,
    words text,document uuid,source_locator text,period_key integer,confidence core.claim_class,decision text)
RETURNS uuid LANGUAGE plpgsql AS $$
DECLARE old core.entity_attribute; next_revision integer; result uuid;
BEGIN
    PERFORM pg_advisory_xact_lock(hashtextextended(ds::text||entity_key::text||field||series_key,0));
    SELECT * INTO old FROM core.entity_attribute a WHERE
        (a.dataset,a.entity_id,a.attribute,a.series,a.source_id,a.locator)=(ds,entity_key,field,series_key,document,source_locator);
    IF FOUND THEN
        IF (old.value,old.classification,old.source_period) IS DISTINCT FROM (words,confidence,period_key) THEN
            RAISE EXCEPTION 'Conflicting attribute extraction from the same version and locator';
        END IF;
        RETURN old.id;
    END IF;
    SELECT coalesce(max(a.revision),0)+1 INTO next_revision FROM core.entity_attribute a
        WHERE (a.dataset,a.entity_id,a.attribute,a.series)=(ds,entity_key,field,series_key);
    INSERT INTO core.entity_attribute(dataset,entity_id,attribute,series,revision,value,source_id,locator,classification,
        methodology,source_period) VALUES(ds,entity_key,field,series_key,next_revision,words,document,source_locator,
        confidence,'1',period_key) RETURNING id INTO result;
    PERFORM core.record_review(ds,NULL,result,decision,'cited-attribute-extraction',1);
    RETURN result;
END $$;

CREATE OR REPLACE FUNCTION core.extract_entity_attributes(ds core.dataset,entity_key uuid,document uuid)
RETURNS void LANGUAGE plpgsql AS $$
DECLARE
    e core.entity; s core.source_record; record jsonb; name_value text; name_field text; kind_value text;
    type_field text; identity_field text; period_key integer:=0; fixture jsonb;
BEGIN
    SELECT * INTO STRICT e FROM core.entity WHERE (dataset,id)=(ds,entity_key);
    SELECT * INTO STRICT s FROM core.source_record WHERE (dataset,id)=(ds,document);
    record:=s.original;
    IF ds='synthetic' AND s.source_key='Fictional entity register' THEN
        fixture:=record->'entities'->entity_key::text;
        IF fixture IS NULL THEN RETURN; END IF;
        name_value:=fixture->>'name'; kind_value:=fixture->>'type';
        name_field:='entities.'||entity_key::text||'.name'; type_field:='entities.'||entity_key::text||'.type';
    ELSIF ds='public_record' AND s.publisher='Federal Election Commission' AND record ?& ARRAY['CMTE_ID','CMTE_NM'] THEN
        identity_field:='CMTE_ID'; type_field:='CMTE_ID';
        period_key:=coalesce((substring(s.original_url FROM '/bulk-downloads/([0-9]{4})/'))::int*100,0);
        IF EXISTS (SELECT FROM core.external_id x WHERE (x.dataset,x.entity_id)=(ds,entity_key)
             AND x.namespace='FEC committee ID' AND x.identifier=record->>identity_field) THEN
            kind_value:='organization'; name_field:='CMTE_NM'; name_value:=btrim(record->>name_field);
        ELSIF e.kind='registration' AND s.source_key=record->>identity_field THEN
            kind_value:='registration'; name_field:=identity_field; name_value:='Committee registration '||(record->>identity_field);
        ELSE RETURN; END IF;
    ELSIF ds='public_record' AND s.publisher='Internal Revenue Service' AND record ?& ARRAY['EIN','OBJECT_ID','TAXPAYER_NAME','RETURN_TYPE'] THEN
        identity_field:='EIN'; type_field:='RETURN_TYPE';
        IF record->>'TAX_PERIOD' ~ '^[0-9]{6}$' THEN period_key:=(record->>'TAX_PERIOD')::int; END IF;
        IF EXISTS (SELECT FROM core.external_id x WHERE (x.dataset,x.entity_id)=(ds,entity_key)
             AND x.namespace='IRS EIN' AND x.identifier=record->>identity_field) THEN
            kind_value:='organization'; name_field:='TAXPAYER_NAME'; name_value:=btrim(record->>name_field);
        ELSIF e.kind='filing' AND s.source_key=record->>'OBJECT_ID' THEN
            kind_value:='filing'; name_field:='OBJECT_ID'; name_value:='Form 990 filing '||(record->>name_field);
        ELSE RETURN; END IF;
    ELSE RETURN; END IF;
    PERFORM core.record_entity_attribute(ds,entity_key,'name','',name_value,document,name_field,period_key,'documented','accept'::text);
    PERFORM core.record_entity_attribute(ds,entity_key,'type','',kind_value,document,type_field,period_key,'documented','accept'::text);
    IF identity_field IS NOT NULL THEN
        PERFORM core.record_entity_attribute(ds,entity_key,'registration_detail',identity_field,record->>identity_field,document,
            identity_field,period_key,'documented','accept'::text);
    END IF;
END $$;
DROP FUNCTION core.record_entity_attribute(core.dataset,uuid,text,text,text,uuid,text,integer,core.claim_class,boolean);
ALTER TABLE core.assertion DROP COLUMN reviewed;
ALTER TABLE core.entity_attribute DROP COLUMN reviewed;
