-- Keep the populated geographic reader's original join path. When there
-- are no physical assignments for this reader, the one-time check skips
-- the relationship scan entirely. All returned rows still use both views.
CREATE OR REPLACE VIEW api.place WITH (security_barrier=true) AS
SELECT r.dataset,r.id AS assertion_id,p.name AS place,g.role,p.place_id,
       p.version_id AS place_version_id,p.code_scheme,p.code
FROM api.relationship r JOIN core.geography g ON (g.dataset::text,g.assertion_id)=(r.dataset,r.id)
JOIN api.geographic_reference p ON (p.dataset,p.version_id)=(g.dataset::text,g.place_version_id)
WHERE EXISTS (
    SELECT FROM core.geography present WHERE present.dataset=CASE
        WHEN pg_has_role(current_user,'em_demo_reader','member') THEN 'synthetic'::core.dataset
        ELSE 'public_record'::core.dataset END
);

-- Compute restricted memberships once for the edition. Correlating the
-- membership search with each organization repeats the full reader view.
CREATE OR REPLACE VIEW api.watch_organization WITH (security_barrier=true) AS
WITH documents AS MATERIALIZED (
    SELECT id,export_allowed FROM api.source WHERE dataset='synthetic'
), permitted AS MATERIALIZED (
    SELECT id FROM documents WHERE export_allowed
), restricted AS MATERIALIZED (
    SELECT id FROM documents WHERE NOT export_allowed
), excluded AS MATERIALIZED (
    SELECT l.entity_id FROM api.entity_source l
    WHERE EXISTS (SELECT FROM restricted)
      AND l.source_id IN (SELECT id FROM restricted)
)
SELECT e.id,e.name FROM api.entity e
WHERE e.dataset='synthetic' AND e.kind='organization'
  AND e.name_source_id IN (SELECT id FROM permitted)
  AND e.type_source_id IN (SELECT id FROM permitted)
  AND e.id NOT IN (SELECT entity_id FROM excluded);
