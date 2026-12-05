CREATE TABLE core.metric_definition (
    metric text NOT NULL, version integer NOT NULL CHECK(version>0), definition jsonb NOT NULL,
    PRIMARY KEY(metric,version), CHECK(metric ~ '^[a-z][a-z0-9_]*$')
);
CREATE TRIGGER retain_metric_definition BEFORE UPDATE OR DELETE ON core.metric_definition
FOR EACH ROW EXECUTE FUNCTION core.immutable();

CREATE FUNCTION core.install_metric_definitions(catalog jsonb) RETURNS void LANGUAGE plpgsql AS $$
DECLARE entry record; edition record; required text;
BEGIN
    IF jsonb_typeof(catalog) IS DISTINCT FROM 'object' OR catalog='{}' THEN RAISE EXCEPTION 'Empty metric registry'; END IF;
    IF EXISTS(SELECT FROM core.metric_definition d WHERE catalog->d.metric->(d.version::text) IS DISTINCT FROM d.definition) THEN
        RAISE EXCEPTION 'A published metric version was changed or removed';
    END IF;
    FOR entry IN SELECT * FROM jsonb_each(catalog) LOOP
        IF jsonb_typeof(entry.value) IS DISTINCT FROM 'object' OR entry.value='{}' THEN RAISE EXCEPTION 'Missing metric version'; END IF;
        FOR edition IN SELECT * FROM jsonb_each(entry.value) LOOP
            IF edition.key !~ '^[1-9][0-9]*$' OR jsonb_typeof(edition.value) IS DISTINCT FROM 'object'
                OR edition.value->>'kind' NOT IN ('ranking','count','amount','order') THEN RAISE EXCEPTION 'Invalid metric version'; END IF;
            FOREACH required IN ARRAY ARRAY['name','definition','formula','inclusion','limitations','methodologyVersion','kind'] LOOP
                IF nullif(btrim(edition.value->>required),'') IS NULL THEN RAISE EXCEPTION 'Incomplete metric definition'; END IF;
            END LOOP;
            IF NOT EXISTS(SELECT FROM core.methodology WHERE version=edition.value->>'methodologyVersion') OR
                jsonb_typeof(edition.value->'owners') IS DISTINCT FROM 'array' OR jsonb_array_length(edition.value->'owners')=0 THEN
                RAISE EXCEPTION 'Unowned metric or methodology';
            END IF;
            INSERT INTO core.metric_definition VALUES(entry.key,edition.key::integer,edition.value) ON CONFLICT DO NOTHING;
        END LOOP;
    END LOOP;
END $$;

CREATE VIEW api.metric_definition WITH (security_barrier=true) AS SELECT metric,version,definition FROM core.metric_definition;
GRANT SELECT ON api.metric_definition TO em_reader,em_demo_reader;

ALTER VIEW api.data_version SET SCHEMA core;
ALTER VIEW core.data_version RENAME TO record_data_version;
REVOKE SELECT ON core.record_data_version FROM em_reader,em_demo_reader;
CREATE VIEW api.data_version WITH (security_barrier=true) AS
SELECT s.dataset,'em1-'||left(core.document_content_digest(jsonb_build_array(s.data_version,
        (SELECT jsonb_agg(jsonb_build_array(metric,version,definition) ORDER BY metric COLLATE "C",version)
         FROM core.metric_definition))),24) AS data_version,s.methodology_version
FROM core.record_data_version s;
GRANT SELECT ON api.data_version TO em_reader,em_demo_reader;
