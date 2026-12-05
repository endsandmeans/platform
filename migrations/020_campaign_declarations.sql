CREATE TABLE core.campaign_declaration (
 dataset core.dataset NOT NULL,entity_id uuid NOT NULL,source_id uuid NOT NULL,
 locator text NOT NULL CHECK(btrim(locator)<>''),declaration text NOT NULL CHECK(btrim(declaration)<>''),
 PRIMARY KEY(dataset,entity_id,source_id), FOREIGN KEY(dataset,entity_id) REFERENCES core.entity,
 FOREIGN KEY(dataset,source_id) REFERENCES core.source_record
);
CREATE TRIGGER campaign_declaration_history BEFORE UPDATE OR DELETE ON core.campaign_declaration
 FOR EACH ROW EXECUTE FUNCTION core.immutable();
CREATE VIEW api.campaign_declaration WITH (security_barrier=true) AS
SELECT d.dataset::text,d.entity_id,d.source_id,d.locator,d.declaration FROM core.campaign_declaration d
JOIN api.source s ON (d.dataset::text,d.source_id)=(s.dataset,s.id)
JOIN core.entity e ON (e.dataset,e.id)=(d.dataset,d.entity_id)
WHERE e.publishable AND e.kind='campaign' AND s.source_kind='primary';

CREATE OR REPLACE VIEW api.entity WITH (security_barrier=true) AS
WITH documents AS MATERIALIZED (SELECT dataset,id FROM api.source),
authorized AS MATERIALIZED (
 SELECT x.dataset,x.entity_id FROM core.entity_source x LEFT JOIN documents s
 ON (x.dataset::text,x.source_id)=(s.dataset,s.id)
 GROUP BY x.dataset,x.entity_id HAVING bool_and(s.id IS NOT NULL)
)
SELECT e.dataset::text,e.id,e.kind,e.name FROM core.entity e
WHERE e.publishable AND e.dataset=CASE WHEN pg_has_role(current_user,'em_demo_reader','member')
  THEN 'synthetic'::core.dataset ELSE 'public_record'::core.dataset END
AND ((e.dataset='synthetic' AND EXISTS(SELECT FROM core.admitted_terms t WHERE terms_key='synthetic'
 AND (policy->>'allow_display')::boolean)) OR (e.dataset,e.id) IN(SELECT * FROM authorized))
AND (e.kind<>'campaign' OR (e.dataset::text,e.id) IN(SELECT dataset,entity_id FROM api.campaign_declaration));
GRANT SELECT ON api.campaign_declaration TO em_reader,em_demo_reader;
