-- Source-defined events and beneficiary statements have no funding or causal inputs.
CREATE TABLE core.outcome_event_type (name text PRIMARY KEY);
INSERT INTO core.outcome_event_type VALUES ('election_result'),('vote'),('bill_status'),
    ('regulatory_action'),('case_disposition'),('contract_award');

ALTER TABLE core.entity ADD CONSTRAINT outcome_requires_official_event
    CHECK (kind <> 'outcome') NOT VALID;
ALTER TABLE core.assertion ADD CONSTRAINT beneficiary_requires_source_statement
    CHECK (predicate NOT IN ('beneficiary_of','benefits_from','potentially_benefits_from','has_beneficiary',
        'causes','caused_by','contributes_to_outcome')) NOT VALID;

CREATE FUNCTION core.guard_outcome_endpoint() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    IF EXISTS (SELECT FROM core.entity WHERE dataset=NEW.dataset AND id IN (NEW.subject,NEW.object) AND kind='outcome') THEN
        RAISE EXCEPTION 'An outcome requires a dated official source entry';
    END IF;
    RETURN NEW;
END $$;
CREATE TRIGGER outcome_endpoint BEFORE INSERT ON core.assertion FOR EACH ROW EXECUTE FUNCTION core.guard_outcome_endpoint();

-- Private helper. Only the typed, field-selected projections below are granted to readers.
CREATE VIEW core.civic_source_entries AS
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
WHERE jsonb_typeof(entry.value)='object';

CREATE VIEW api.recorded_outcome WITH (security_barrier=true) AS
WITH valid AS (
    SELECT s.*,CASE WHEN value->>'occurred_on' ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
        AND pg_input_is_valid(value->>'occurred_on','date') THEN (value->>'occurred_on')::date END AS occurred_on
    FROM core.civic_source_entries s
    WHERE rule='event' AND source_kind='primary' AND (fields->'publishers') ? publisher
        AND jsonb_typeof(value->'subject_ids')='array' AND jsonb_typeof(value->'description')='string'
        AND nullif(btrim(value->>'description'),'') IS NOT NULL
)
SELECT s.dataset,e.id AS entity_id,s.source_id,s.ordinal,s.locator,s.is_current,s.occurred_on,
       t.name AS event_type,s.value->>'description' AS description,s.publisher,s.source_kind
FROM valid s JOIN core.outcome_event_type t ON t.name=s.value->>'event_type'
JOIN api.entity e ON e.dataset=s.dataset AND (s.value->'subject_ids') ? e.id::text
WHERE occurred_on IS NOT NULL;

CREATE VIEW api.beneficiary_statement WITH (security_barrier=true) AS
SELECT s.dataset,s.source_id,s.ordinal,s.locator,s.is_current,s.publisher,s.source_kind,
       CASE WHEN s.source_kind='primary' THEN 'documented' ELSE 'reported' END AS classification,
       b.id AS beneficiary_id,b.name AS beneficiary_name,f.id AS from_id,f.name AS from_name,
       s.value->>'relationship' AS predicate,s.value->>'statement' AS statement
FROM core.civic_source_entries s JOIN api.entity b ON b.dataset=s.dataset AND b.id::text=s.value->>'beneficiary_id'
JOIN api.entity f ON f.dataset=s.dataset AND f.id::text=s.value->>'from_id'
WHERE rule='beneficiary' AND s.value->>'relationship' IN ('beneficiary_of','potentially_benefits_from')
  AND jsonb_typeof(s.value->'statement')='string' AND nullif(btrim(s.value->>'statement'),'') IS NOT NULL;

GRANT SELECT ON api.recorded_outcome,api.beneficiary_statement TO em_reader,em_demo_reader;

CREATE OR REPLACE VIEW api.entity WITH (security_barrier=true) AS
WITH documents AS MATERIALIZED (SELECT dataset,id FROM api.source),
authorized AS MATERIALIZED (
 SELECT x.dataset,x.entity_id FROM core.entity_source x LEFT JOIN documents s
 ON (x.dataset::text,x.source_id)=(s.dataset,s.id)
 GROUP BY x.dataset,x.entity_id HAVING bool_and(s.id IS NOT NULL)
)
SELECT e.dataset::text,e.id,e.kind,e.name FROM core.entity e
WHERE e.publishable AND e.kind NOT IN ('objective','outcome') AND e.dataset=CASE WHEN pg_has_role(current_user,'em_demo_reader','member')
  THEN 'synthetic'::core.dataset ELSE 'public_record'::core.dataset END
AND ((e.dataset='synthetic' AND EXISTS(SELECT FROM core.admitted_terms t WHERE terms_key='synthetic'
 AND (policy->>'allow_display')::boolean)) OR (e.dataset,e.id) IN(SELECT * FROM authorized))
AND (e.kind<>'campaign' OR (e.dataset::text,e.id) IN(SELECT dataset,entity_id FROM api.campaign_declaration));
CREATE OR REPLACE VIEW api.relationship WITH (security_barrier=true) AS
WITH endpoints AS MATERIALIZED (SELECT dataset,id FROM api.entity),
     sources AS MATERIALIZED (SELECT dataset,id FROM api.source)
SELECT a.dataset::text,a.id,a.claim_key,a.revision,a.subject,a.predicate,a.object,
       a.classification::text,a.statement,a.attribution,a.limitations,
       a.effective_from,a.effective_to,a.methodology,a.source_id,a.locator,
       EXISTS (SELECT FROM core.citation c JOIN sources cs ON cs.id=c.source_id
           WHERE (c.dataset,c.assertion_id)=(a.dataset,a.id) AND c.stance='challenges'
             AND cs.dataset=c.dataset::text) AS challenged
FROM core.assertion a
WHERE a.reviewed AND a.predicate NOT IN ('pursues','beneficiary_of','benefits_from','potentially_benefits_from','has_beneficiary','causes','caused_by','contributes_to_outcome') AND NOT EXISTS(SELECT FROM core.assertion later WHERE
    (later.dataset,later.claim_key)=(a.dataset,a.claim_key) AND later.revision>a.revision)
AND (a.dataset::text,a.subject) IN (SELECT dataset,id FROM endpoints)
AND (a.dataset::text,a.object) IN (SELECT dataset,id FROM endpoints)
AND (a.dataset::text,a.source_id) IN (SELECT dataset,id FROM sources);
