-- Normalization is separate from the decision to publish an entity label.
ALTER TABLE core.entity ADD COLUMN publishable boolean NOT NULL DEFAULT false;
CREATE OR REPLACE VIEW api.entity WITH (security_barrier=true) AS
SELECT dataset::text, id, kind, name FROM core.entity
WHERE publishable AND dataset = CASE WHEN pg_has_role(current_user,'em_demo_reader','member')
    THEN 'synthetic'::core.dataset ELSE 'public_record'::core.dataset END;

CREATE OR REPLACE VIEW api.relationship WITH (security_barrier=true) AS
SELECT a.dataset::text, a.id, a.claim_key, a.revision, a.subject, a.predicate, a.object,
       a.classification::text, a.statement, a.attribution, a.limitations,
       a.effective_from, a.effective_to, a.methodology, a.source_id, a.locator,
       EXISTS (SELECT FROM core.citation c JOIN api.source cs ON cs.id=c.source_id
               WHERE (c.dataset,c.assertion_id)=(a.dataset,a.id) AND c.stance='challenges'
               AND cs.dataset=c.dataset::text) AS challenged
FROM core.assertion a JOIN api.source s ON (s.dataset,s.id)=(a.dataset::text,a.source_id)
JOIN api.entity sub ON (sub.dataset,sub.id)=(a.dataset::text,a.subject)
JOIN api.entity obj ON (obj.dataset,obj.id)=(a.dataset::text,a.object)
WHERE a.reviewed AND NOT EXISTS (
    SELECT FROM core.assertion later WHERE (later.dataset,later.claim_key)=(a.dataset,a.claim_key)
    AND later.revision > a.revision
);
