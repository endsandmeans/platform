-- Existing objectives already require an accepted entry review. Use the
-- reviewed source IDs before parsing filing JSON, then apply the existing
-- source rights and latest decision for each original locator.
CREATE OR REPLACE VIEW api.objective_source_entry WITH (security_barrier=true) AS
WITH permitted AS MATERIALIZED (
    SELECT v.dataset,v.id AS source_id,s.original,t.policy->'objective_fields' AS fields
    FROM (
        SELECT * FROM api.source WHERE id=ANY(ARRAY(
            SELECT DISTINCT r.source_id FROM core.claim_review r
            WHERE r.source_id IS NOT NULL AND r.entry_kind='objective'
        ))
    ) v JOIN core.source_record s ON (s.dataset::text,s.id)=(v.dataset,v.id)
    JOIN core.admitted_terms t ON t.terms_key=s.terms_key
    WHERE jsonb_typeof(t.policy->'objective_fields')='object' AND s.source_kind='primary'
), entries AS (
    SELECT p.*,e.canonical_id AS entity_id,j.entry,j.ordinal
    FROM permitted p CROSS JOIN LATERAL jsonb_array_elements(
        CASE WHEN jsonb_typeof(p.original->(p.fields->>'entries'))='array'
             THEN p.original->(p.fields->>'entries') ELSE '[]'::jsonb END
    ) WITH ORDINALITY j(entry,ordinal)
    JOIN core.entity_member e ON e.dataset=p.dataset AND j.entry->>(p.fields->>'subject')=e.id::text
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

-- Every published beneficiary entry already requires an entry review.
-- An empty review population can skip the endpoint and filing joins.
CREATE OR REPLACE VIEW api.beneficiary_statement WITH (security_barrier=true) AS
SELECT s.dataset,s.source_id,s.ordinal,s.locator,s.is_current,s.publisher,s.source_kind,
       CASE WHEN s.source_kind='primary' THEN 'documented' ELSE 'reported' END AS classification,
       b.id AS beneficiary_id,b.name AS beneficiary_name,f.id AS from_id,f.name AS from_name,
       s.value->>'relationship' AS predicate,s.value->>'statement' AS statement
FROM core.civic_source_entries s JOIN core.entity_member bm ON bm.dataset=s.dataset AND bm.id::text=s.value->>'beneficiary_id'
JOIN api.entity b ON (b.dataset,b.id)=(bm.dataset,bm.canonical_id)
JOIN core.entity_member fm ON fm.dataset=s.dataset AND fm.id::text=s.value->>'from_id'
JOIN api.entity f ON (f.dataset,f.id)=(fm.dataset,fm.canonical_id)
WHERE rule='beneficiary' AND s.value->>'relationship' IN ('beneficiary_of','potentially_benefits_from')
  AND jsonb_typeof(s.value->'statement')='string' AND nullif(btrim(s.value->>'statement'),'') IS NOT NULL
  AND EXISTS (SELECT FROM core.claim_review r
    WHERE r.source_id IS NOT NULL AND r.entry_kind='beneficiary');
