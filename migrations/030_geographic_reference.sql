CREATE TABLE core.geographic_place (
    dataset core.dataset NOT NULL, id uuid NOT NULL, code_scheme text NOT NULL CHECK (btrim(code_scheme)<>''),
    code text NOT NULL CHECK (btrim(code)<>''), PRIMARY KEY (dataset,id), UNIQUE (dataset,code_scheme,code)
);
CREATE TABLE core.geographic_version (
    dataset core.dataset NOT NULL, id uuid NOT NULL, place_id uuid NOT NULL, parent_id uuid,
    name text NOT NULL CHECK (btrim(name)<>''), place_type text NOT NULL CHECK (btrim(place_type)<>''),
    valid_from date, valid_to date, terms_key text NOT NULL REFERENCES core.source_terms,
    reference_url text NOT NULL, locator text NOT NULL, verified boolean NOT NULL,
    PRIMARY KEY (dataset,id), FOREIGN KEY (dataset,place_id) REFERENCES core.geographic_place,
    FOREIGN KEY (dataset,parent_id) REFERENCES core.geographic_place,
    CHECK (parent_id IS DISTINCT FROM place_id), CHECK (valid_from<=valid_to),
    CHECK ((dataset='synthetic')=(terms_key='synthetic')),
    CHECK (NOT verified OR (btrim(reference_url)<>'' AND btrim(locator)<>''))
);
CREATE INDEX geographic_version_place ON core.geographic_version(dataset,place_id);
CREATE FUNCTION core.validate_geographic_version() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    -- Reference changes are rare. Serialize edits to prevent concurrent overlaps or parent cycles.
    PERFORM pg_advisory_xact_lock(21873011);
    IF EXISTS (SELECT FROM core.geographic_version v WHERE (v.dataset,v.place_id)=(NEW.dataset,NEW.place_id)
        AND v.id<>NEW.id AND daterange(v.valid_from,v.valid_to,'[]') && daterange(NEW.valid_from,NEW.valid_to,'[]')) THEN
        RAISE EXCEPTION 'Geographic versions overlap';
    END IF;
    IF EXISTS (WITH RECURSIVE ancestors(id,period) AS (
        SELECT NEW.parent_id,daterange(NEW.valid_from,NEW.valid_to,'[]')
        UNION SELECT v.parent_id,a.period * daterange(v.valid_from,v.valid_to,'[]')
          FROM ancestors a JOIN core.geographic_version v ON v.dataset=NEW.dataset AND v.place_id=a.id
          WHERE v.parent_id IS NOT NULL AND a.period && daterange(v.valid_from,v.valid_to,'[]')
    ) SELECT FROM ancestors WHERE id=NEW.place_id) THEN
        RAISE EXCEPTION 'Geographic parent cycle';
    END IF;
    RETURN NEW;
END $$;
CREATE TRIGGER valid_geographic_boundaries BEFORE INSERT OR UPDATE ON core.geographic_version
    FOR EACH ROW EXECUTE FUNCTION core.validate_geographic_version();
CREATE VIEW api.geographic_reference WITH (security_barrier=true) AS
SELECT v.dataset::text,p.id AS place_id,v.id AS version_id,p.code_scheme,p.code,v.name,v.place_type,v.parent_id,
       v.valid_from,v.valid_to,v.reference_url,v.locator,v.verified,v.terms_key,
       t.policy->>'terms_url' AS terms_url
FROM core.geographic_version v JOIN core.geographic_place p ON (p.dataset,p.id)=(v.dataset,v.place_id)
JOIN core.admitted_terms t ON t.terms_key=v.terms_key
WHERE (t.policy->>'allow_display')::boolean AND v.dataset=CASE WHEN pg_has_role(current_user,'em_demo_reader','member')
    THEN 'synthetic'::core.dataset ELSE 'public_record'::core.dataset END;
GRANT SELECT ON api.geographic_reference TO em_reader,em_demo_reader;
