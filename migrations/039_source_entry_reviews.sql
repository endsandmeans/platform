CREATE VIEW core.latest_entry_review AS
SELECT DISTINCT ON(dataset,source_id,entry_kind,entry_locator) dataset,source_id,entry_kind,entry_locator,decision
FROM core.claim_review WHERE source_id IS NOT NULL ORDER BY dataset,source_id,entry_kind,entry_locator,id DESC;

CREATE FUNCTION core.review_source_fields(s core.source_record) RETURNS void LANGUAGE sql AS $$
    SELECT core.record_review(s.dataset,NULL,NULL,'accept','typed-source-entry',1,NULL,NULL,s.id,k.kind,
        (t.policy->k.mapping->>'entries')||'['||(e.ordinal-1)::text||']')
    FROM core.source_terms t CROSS JOIN (VALUES ('objective','objective_fields'),
        ('event','outcome_event_fields'),('beneficiary','beneficiary_fields')) k(kind,mapping)
    CROSS JOIN LATERAL jsonb_array_elements(CASE WHEN jsonb_typeof(s.original->(t.policy->k.mapping->>'entries'))='array'
        THEN s.original->(t.policy->k.mapping->>'entries') ELSE '[]'::jsonb END) WITH ORDINALITY e(entry,ordinal)
    WHERE t.terms_key=s.terms_key AND jsonb_typeof(entry)='object'
$$;
CREATE FUNCTION core.review_new_source_fields() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN PERFORM core.review_source_fields(NEW); RETURN NEW; END $$;
CREATE TRIGGER review_new_source_fields AFTER INSERT ON core.source_record FOR EACH ROW EXECUTE FUNCTION core.review_new_source_fields();
SELECT core.review_source_fields(s) FROM core.source_record s;
CREATE FUNCTION core.review_new_declaration() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    PERFORM core.record_review(NEW.dataset,NULL,NULL,'accept','explicit-campaign-declaration',1,NULL,NULL,
        NEW.source_id,'declaration',NEW.entity_id::text||'/'||NEW.locator);
    RETURN NEW;
END $$;
CREATE TRIGGER review_new_declaration AFTER INSERT ON core.campaign_declaration FOR EACH ROW EXECUTE FUNCTION core.review_new_declaration();
SELECT core.record_review(d.dataset,NULL,NULL,'accept','explicit-campaign-declaration',1,NULL,NULL,
    d.source_id,'declaration',d.entity_id::text||'/'||d.locator) FROM core.campaign_declaration d;

CREATE OR REPLACE VIEW core.permitted_campaign_declaration WITH (security_barrier=true) AS
SELECT d.dataset::text,d.entity_id,d.source_id,d.locator,d.declaration FROM core.campaign_declaration d
JOIN api.source s ON (d.dataset::text,d.source_id)=(s.dataset,s.id)
JOIN core.latest_entry_review r ON (r.dataset,r.source_id,r.entry_kind,r.entry_locator)=
    (d.dataset,d.source_id,'declaration',d.entity_id::text||'/'||d.locator)
WHERE s.source_kind='primary' AND r.decision='accept';

CREATE OR REPLACE VIEW api.objective_source_entry WITH (security_barrier=true) AS
WITH permitted AS MATERIALIZED (
    SELECT v.dataset,v.id AS source_id,s.original,t.policy->'objective_fields' AS fields
    FROM api.source v JOIN core.source_record s ON (s.dataset::text,s.id)=(v.dataset,v.id)
    JOIN core.admitted_terms t ON t.terms_key=s.terms_key
    WHERE jsonb_typeof(t.policy->'objective_fields')='object' AND s.source_kind='primary'
), entries AS (
    SELECT p.*,e.id AS entity_id,j.entry,j.ordinal
    FROM permitted p CROSS JOIN LATERAL jsonb_array_elements(
        CASE WHEN jsonb_typeof(p.original->(p.fields->>'entries'))='array'
             THEN p.original->(p.fields->>'entries') ELSE '[]'::jsonb END
    ) WITH ORDINALITY j(entry,ordinal)
    JOIN api.entity e ON e.dataset=p.dataset AND j.entry->>(p.fields->>'subject')=e.id::text
), extracted AS (
    SELECT dataset,entity_id,source_id,ordinal,
        (fields->>'entries')||'['||(ordinal-1)::text||']' AS locator,
        CASE WHEN jsonb_typeof(entry->(fields->>'quote'))='string' THEN entry->>(fields->>'quote') END AS quotation,
        CASE WHEN jsonb_typeof(entry->(fields->>'code'))='string' THEN entry->>(fields->>'code') END AS code,
        CASE WHEN jsonb_typeof(entry->(fields->>'label'))='string' THEN entry->>(fields->>'label') END AS label,
        CASE WHEN jsonb_typeof(entry->(fields->>'definition'))='string' THEN entry->>(fields->>'definition') END AS definition,
        entry->>(fields->>'status')=fields->>'undisclosed_value' AS undisclosed
    FROM entries
)
SELECT dataset,entity_id,source_id,ordinal,locator,
       CASE WHEN quotation IS NOT NULL THEN 'quotation' WHEN code IS NOT NULL THEN 'code' ELSE 'not_disclosed' END AS form,
       quotation,code,label,definition
FROM extracted x WHERE EXISTS (SELECT FROM core.latest_entry_review r
    WHERE (r.dataset::text,r.source_id,r.entry_kind,r.entry_locator)=(x.dataset,x.source_id,'objective',x.locator) AND r.decision='accept') AND (
    (nullif(btrim(quotation),'') IS NOT NULL AND code IS NULL AND label IS NULL AND definition IS NULL AND undisclosed IS NOT TRUE)
 OR (quotation IS NULL AND nullif(btrim(code),'') IS NOT NULL AND nullif(btrim(label),'') IS NOT NULL
       AND nullif(btrim(definition),'') IS NOT NULL AND undisclosed IS NOT TRUE)
 OR (quotation IS NULL AND code IS NULL AND label IS NULL AND definition IS NULL AND undisclosed IS TRUE));

CREATE OR REPLACE VIEW core.civic_source_entries AS
SELECT published.dataset,s.id AS source_id,s.publisher,s.source_kind,policy.rule,policy.fields,
       entry.value,entry.ordinal,policy.fields->>'entries'||'['||(entry.ordinal-1)::text||']' AS locator,
       NOT EXISTS (SELECT FROM core.source_record later WHERE
           (later.dataset,later.publisher,later.source_key)=(s.dataset,s.publisher,s.source_key)
           AND later.version>s.version) AS is_current
FROM api.source published JOIN core.source_record s ON (s.dataset::text,s.id)=(published.dataset,published.id)
JOIN core.admitted_terms t ON t.terms_key=s.terms_key
CROSS JOIN LATERAL (VALUES ('event',t.policy->'outcome_event_fields'),('beneficiary',t.policy->'beneficiary_fields')) policy(rule,fields)
CROSS JOIN LATERAL jsonb_array_elements(CASE WHEN jsonb_typeof(s.original->(policy.fields->>'entries'))='array'
    THEN s.original->(policy.fields->>'entries') ELSE '[]'::jsonb END) WITH ORDINALITY entry(value,ordinal)
JOIN core.latest_entry_review r ON (r.dataset,r.source_id,r.entry_kind,r.entry_locator)=(s.dataset,s.id,
    policy.rule,(policy.fields->>'entries')||'['||(entry.ordinal-1)::text||']')
WHERE r.decision='accept' AND jsonb_typeof(entry.value)='object';
