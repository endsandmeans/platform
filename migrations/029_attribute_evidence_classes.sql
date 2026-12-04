-- A normalized identity keeps the evidence class of its own field.
CREATE FUNCTION core.validate_entity_attribute() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    IF NEW.attribute='type' AND NOT EXISTS(SELECT FROM core.entity_type WHERE name=NEW.value) THEN
        RAISE EXCEPTION 'Entity type attribute must use a registered type';
    END IF;
    IF NEW.classification='documented' AND NOT EXISTS(SELECT FROM core.source_record
        WHERE (dataset,id)=(NEW.dataset,NEW.source_id) AND source_kind='primary') THEN
        RAISE EXCEPTION 'A documented attribute requires a primary source';
    END IF;
    RETURN NEW;
END $$;
CREATE TRIGGER validate_entity_attribute BEFORE INSERT ON core.entity_attribute
    FOR EACH ROW EXECUTE FUNCTION core.validate_entity_attribute();

CREATE OR REPLACE VIEW api.entity WITH (security_barrier=true) AS
WITH documents AS MATERIALIZED (SELECT id,dataset FROM api.source),
authorized AS MATERIALIZED (
  SELECT x.dataset,x.entity_id FROM core.entity_source x LEFT JOIN documents s
    ON (x.dataset::text,x.source_id)=(s.dataset,s.id)
  GROUP BY x.dataset,x.entity_id HAVING bool_and(s.id IS NOT NULL)
), attributes AS (
  SELECT a.dataset,a.entity_id,
    max(a.value) FILTER (WHERE a.attribute='name') AS name,
    max(a.classification::text) FILTER (WHERE a.attribute='name') AS name_classification,
    max(a.classification::text) FILTER (WHERE a.attribute='type') AS type_classification,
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
SELECT e.dataset::text,e.id,a.kind,a.name,a.name_source_id,a.name_attribute_id,a.type_source_id,a.type_attribute_id,a.name_classification,a.type_classification
FROM core.entity e JOIN attributes a ON (a.dataset,a.entity_id)=(e.dataset,e.id)
WHERE e.publishable AND a.name IS NOT NULL AND a.kind IS NOT NULL
  AND (e.dataset,e.id) IN (SELECT * FROM authorized) AND a.kind NOT IN ('objective','outcome')
  AND (a.kind<>'campaign' OR (e.dataset::text,e.id) IN(SELECT dataset,entity_id FROM core.permitted_campaign_declaration));
