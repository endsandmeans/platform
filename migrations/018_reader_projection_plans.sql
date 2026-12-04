-- Reuse the terms-filtered endpoint and source sets within each statement.
-- Re-expanding the security-barrier joins for each endpoint made the bounded
-- local homepage exceed the database reader's five-second timeout.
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
WHERE a.reviewed AND NOT EXISTS(SELECT FROM core.assertion later WHERE
    (later.dataset,later.claim_key)=(a.dataset,a.claim_key) AND later.revision>a.revision)
AND (a.dataset::text,a.subject) IN (SELECT dataset,id FROM endpoints)
AND (a.dataset::text,a.object) IN (SELECT dataset,id FROM endpoints)
AND (a.dataset::text,a.source_id) IN (SELECT dataset,id FROM sources);

CREATE OR REPLACE VIEW api.entity_source WITH (security_barrier=true) AS
WITH endpoints AS MATERIALIZED (SELECT dataset,id FROM api.entity),
     sources AS MATERIALIZED (SELECT dataset,id FROM api.source)
SELECT x.dataset::text,x.entity_id,x.source_id FROM core.entity_source x
WHERE (x.dataset::text,x.entity_id) IN (SELECT dataset,id FROM endpoints)
AND (x.dataset::text,x.source_id) IN (SELECT dataset,id FROM sources);
