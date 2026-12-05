-- Objective attribution does not establish an entity name. Resolve the subject
-- from its exact source reference and keep the issuing version independently readable.
CREATE VIEW api.objective_source_entry WITH (security_barrier=true) AS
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
FROM extracted WHERE
    (nullif(btrim(quotation),'') IS NOT NULL AND code IS NULL AND label IS NULL AND definition IS NULL AND undisclosed IS NOT TRUE)
 OR (quotation IS NULL AND nullif(btrim(code),'') IS NOT NULL AND nullif(btrim(label),'') IS NOT NULL
       AND nullif(btrim(definition),'') IS NOT NULL AND undisclosed IS NOT TRUE)
 OR (quotation IS NULL AND code IS NULL AND label IS NULL AND definition IS NULL AND undisclosed IS TRUE);

CREATE OR REPLACE VIEW api.stated_objective WITH (security_barrier=true) AS
SELECT o.* FROM api.objective_source_entry o
JOIN core.source_record s ON (o.dataset,o.source_id)=(s.dataset::text,s.id)
WHERE NOT EXISTS (SELECT FROM core.source_record later WHERE
    (later.dataset,later.publisher,later.source_key)=(s.dataset,s.publisher,s.source_key)
    AND later.version>s.version);
GRANT SELECT ON api.objective_source_entry TO em_reader,em_demo_reader;
