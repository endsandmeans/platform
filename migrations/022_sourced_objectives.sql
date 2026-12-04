-- Legacy unstructured objectives remain available to the owner for evidence review.
-- New objective statements are projections of source fields, never independent prose.
ALTER TABLE core.entity ADD CONSTRAINT objective_requires_source_fields
    CHECK (kind <> 'objective') NOT VALID;
ALTER TABLE core.assertion ADD CONSTRAINT objective_assignment_requires_source_fields
    CHECK (predicate <> 'pursues') NOT VALID;

CREATE VIEW api.stated_objective WITH (security_barrier=true) AS
WITH permitted AS MATERIALIZED (
    SELECT x.dataset,x.entity_id,x.source_id,s.original,t.policy->'objective_fields' AS fields
    FROM api.entity_source x
    JOIN core.source_record s ON (s.dataset::text,s.id)=(x.dataset,x.source_id)
    JOIN core.admitted_terms t USING(terms_key)
    WHERE jsonb_typeof(t.policy->'objective_fields')='object' AND s.source_kind='primary'
      AND NOT EXISTS (SELECT FROM core.source_record later WHERE
          (later.dataset,later.publisher,later.source_key)=(s.dataset,s.publisher,s.source_key)
          AND later.version>s.version)
), entries AS (
    SELECT p.*,j.entry,j.ordinal
    FROM permitted p CROSS JOIN LATERAL jsonb_array_elements(
        CASE WHEN jsonb_typeof(p.original->(p.fields->>'entries'))='array'
             THEN p.original->(p.fields->>'entries') ELSE '[]'::jsonb END
    ) WITH ORDINALITY j(entry,ordinal)
    WHERE j.entry->>(p.fields->>'subject')=p.entity_id::text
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

GRANT SELECT ON api.stated_objective TO em_reader,em_demo_reader;

CREATE OR REPLACE VIEW api.entity WITH (security_barrier=true) AS
WITH documents AS MATERIALIZED (SELECT dataset,id FROM api.source),
authorized AS MATERIALIZED (
 SELECT x.dataset,x.entity_id FROM core.entity_source x LEFT JOIN documents s
 ON (x.dataset::text,x.source_id)=(s.dataset,s.id)
 GROUP BY x.dataset,x.entity_id HAVING bool_and(s.id IS NOT NULL)
)
SELECT e.dataset::text,e.id,e.kind,e.name FROM core.entity e
WHERE e.publishable AND e.kind<>'objective' AND e.dataset=CASE WHEN pg_has_role(current_user,'em_demo_reader','member')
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
WHERE a.reviewed AND a.predicate<>'pursues' AND NOT EXISTS(SELECT FROM core.assertion later WHERE
    (later.dataset,later.claim_key)=(a.dataset,a.claim_key) AND later.revision>a.revision)
AND (a.dataset::text,a.subject) IN (SELECT dataset,id FROM endpoints)
AND (a.dataset::text,a.object) IN (SELECT dataset,id FROM endpoints)
AND (a.dataset::text,a.source_id) IN (SELECT dataset,id FROM sources);
