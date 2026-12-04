-- A field URL can be reconstructed from the same source and locator after a rebuild.
CREATE FUNCTION core.attribute_reference(entity_key uuid,field text,series_key text,document uuid,source_locator text)
RETURNS uuid LANGUAGE sql IMMUTABLE STRICT PARALLEL SAFE AS $$
    SELECT md5(jsonb_build_array(entity_key,field,series_key,document,source_locator)::text)::uuid
$$;
CREATE OR REPLACE VIEW api.entity WITH (security_barrier=true) AS
WITH documents AS MATERIALIZED (SELECT id,dataset FROM api.source),
authorized AS MATERIALIZED (
  SELECT x.dataset,x.entity_id FROM core.entity_source x LEFT JOIN documents s
    ON (x.dataset::text,x.source_id)=(s.dataset,s.id)
  GROUP BY x.dataset,x.entity_id HAVING bool_and(s.id IS NOT NULL)
), attributes AS (
  SELECT a.dataset,a.entity_id,
    max(a.value) FILTER (WHERE a.attribute='name') AS name,
    max(a.value) FILTER (WHERE a.attribute='type') AS kind,
    (max(a.source_id::text) FILTER (WHERE a.attribute='name'))::uuid AS name_source_id,
    (max(a.source_id::text) FILTER (WHERE a.attribute='type'))::uuid AS type_source_id,
    (max(core.attribute_reference(a.entity_id,a.attribute,a.series,a.source_id,a.locator)::text)
        FILTER (WHERE a.attribute='name'))::uuid AS name_attribute_id,
    (max(core.attribute_reference(a.entity_id,a.attribute,a.series,a.source_id,a.locator)::text)
        FILTER (WHERE a.attribute='type'))::uuid AS type_attribute_id
  FROM core.ranked_attributes a WHERE a.position=1 AND a.reviewed AND a.attribute IN ('name','type')
    AND a.dataset=CASE WHEN pg_has_role(current_user,'em_demo_reader','member') THEN 'synthetic'::core.dataset ELSE 'public_record'::core.dataset END
    AND a.source_id IN (SELECT id FROM documents)
  GROUP BY a.dataset,a.entity_id
)
SELECT e.dataset::text,e.id,a.kind,a.name,a.name_source_id,a.name_attribute_id,a.type_source_id,a.type_attribute_id
FROM core.entity e JOIN attributes a ON (a.dataset,a.entity_id)=(e.dataset,e.id)
WHERE e.publishable AND a.name IS NOT NULL AND a.kind IS NOT NULL
  AND (e.dataset,e.id) IN (SELECT * FROM authorized) AND a.kind NOT IN ('objective','outcome')
  AND (a.kind<>'campaign' OR (e.dataset::text,e.id) IN(SELECT dataset,entity_id FROM api.campaign_declaration));

CREATE OR REPLACE VIEW api.entity_attribute WITH (security_barrier=true) AS
WITH admitted AS MATERIALIZED (SELECT dataset,id FROM api.entity), documents AS MATERIALIZED (SELECT dataset,id FROM api.source)
SELECT a.dataset::text,core.attribute_reference(a.entity_id,a.attribute,a.series,a.source_id,a.locator) AS id,a.entity_id,a.attribute,a.series,a.revision,a.value,a.source_id,a.locator,
    a.classification::text,a.methodology,a.recorded_at,a.position=1 AS is_current
FROM core.ranked_attributes a JOIN admitted e ON (e.dataset,e.id)=(a.dataset::text,a.entity_id)
JOIN documents d ON (d.dataset,d.id)=(a.dataset::text,a.source_id)
JOIN core.source_record s ON (s.dataset,s.id)=(a.dataset,a.source_id)
JOIN core.admitted_terms t ON t.terms_key=s.terms_key
WHERE a.reviewed AND (a.attribute IN ('name','type','registration_detail') OR
  ((t.policy->'display_attributes') ? a.attribute AND (a.attribute<>'stated_mission' OR EXISTS(
    SELECT FROM api.objective_source_entry o WHERE (o.entity_id,o.source_id,o.quotation)=(a.entity_id,a.source_id,a.value)))));
