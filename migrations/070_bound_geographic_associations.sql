-- Start from recorded geographic associations before consulting the full
-- relationship population. Both joins retain their original reader rules.
-- An edition without associations can answer without expanding any edges.
CREATE OR REPLACE VIEW api.place WITH (security_barrier=true) AS
WITH associations AS MATERIALIZED (
    SELECT g.dataset::text AS dataset, g.assertion_id, p.name AS place, g.role,
           p.place_id, p.version_id AS place_version_id, p.code_scheme, p.code
    FROM core.geography g
    JOIN api.geographic_reference p
      ON (p.dataset, p.version_id) = (g.dataset::text, g.place_version_id)
)
SELECT a.dataset, a.assertion_id, a.place, a.role, a.place_id,
       a.place_version_id, a.code_scheme, a.code
FROM associations a JOIN api.relationship r
  ON (r.dataset, r.id) = (a.dataset, a.assertion_id)
WHERE EXISTS (SELECT FROM associations);
