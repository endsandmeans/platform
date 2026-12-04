CREATE TABLE core.import_run (
    dataset core.dataset NOT NULL, source text NOT NULL, period text NOT NULL, jurisdiction text NOT NULL,
    archive_sha256 text NOT NULL, sample_rule text NOT NULL, eligible_count integer NOT NULL,
    selected_count integer NOT NULL, imported_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY(dataset,source,archive_sha256,sample_rule)
);
CREATE TABLE core.entity_source (
    dataset core.dataset NOT NULL, entity_id uuid NOT NULL, source_id uuid NOT NULL,
    PRIMARY KEY(dataset,entity_id,source_id),
    FOREIGN KEY(dataset,entity_id) REFERENCES core.entity,
    FOREIGN KEY(dataset,source_id) REFERENCES core.source_record
);
CREATE VIEW api.entity_source WITH (security_barrier=true) AS
SELECT e.dataset,e.id AS entity_id,s.id AS source_id FROM core.entity_source x
JOIN api.entity e ON (e.dataset,e.id)=(x.dataset::text,x.entity_id)
JOIN api.source s ON (s.dataset,s.id)=(e.dataset,x.source_id);
CREATE VIEW api.coverage WITH (security_barrier=true) AS
SELECT dataset::text,source,period,jurisdiction,archive_sha256,sample_rule,eligible_count,selected_count,imported_at
FROM core.import_run WHERE dataset = CASE WHEN pg_has_role(current_user,'em_demo_reader','member')
    THEN 'synthetic'::core.dataset ELSE 'public_record'::core.dataset END;
GRANT SELECT ON api.entity_source,api.coverage TO em_reader,em_demo_reader;
