-- Materialized feed files live outside the web root. A file is served only
-- while its MVCC snapshot includes every committed input change. Transaction
-- IDs can commit out of order; a maximum transaction ID cannot prove freshness.
CREATE SCHEMA watch;
REVOKE ALL ON SCHEMA watch FROM PUBLIC;
CREATE TABLE watch.instance (id uuid PRIMARY KEY DEFAULT gen_random_uuid());
INSERT INTO watch.instance DEFAULT VALUES;
CREATE TABLE watch.input_change (transaction_id xid8 PRIMARY KEY);
CREATE FUNCTION watch.mark_change() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
BEGIN
  INSERT INTO watch.input_change VALUES(pg_current_xact_id()) ON CONFLICT DO NOTHING;
  RETURN NULL;
END $$;

CREATE TABLE core.race_filing (
 dataset core.dataset NOT NULL CHECK(dataset='synthetic'), race_id uuid NOT NULL,
 declaration_source uuid NOT NULL, ordinal integer NOT NULL CHECK(ordinal>=0),
 PRIMARY KEY(dataset,declaration_source,ordinal),
 FOREIGN KEY(dataset,declaration_source) REFERENCES core.source_record
);
CREATE TRIGGER retain_race_filing BEFORE UPDATE OR DELETE ON core.race_filing FOR EACH ROW EXECUTE FUNCTION core.immutable();
CREATE VIEW api.race_filing WITH (security_barrier=true) AS
WITH admitted AS MATERIALIZED (SELECT id,dataset FROM api.source WHERE dataset='synthetic' AND export_allowed)
SELECT c.race_id,fields.item->>'race' AS race_name,s.id AS source_id,d.id declaration_source,
       'race_entries['||c.ordinal||']' locator
FROM core.race_filing c JOIN core.source_record d ON (c.dataset,c.declaration_source)=(d.dataset,d.id)
JOIN admitted a ON a.id=d.id
CROSS JOIN LATERAL (SELECT d.original->'race_entries'->c.ordinal AS item) fields
JOIN admitted s ON s.id::text=fields.item->>'source'
WHERE fields.item->>'id'=c.race_id::text AND nullif(btrim(fields.item->>'race'),'') IS NOT NULL
AND NOT EXISTS(SELECT FROM core.source_record later WHERE
  (later.dataset,later.publisher,later.source_key)=(d.dataset,d.publisher,d.source_key) AND later.version>d.version);
GRANT SELECT ON api.race_filing TO em_demo_reader,em_reader;

-- Include the cited memberships in the canonical edition, including the
-- distinction between a staged declaration and its admitted race entries.
ALTER VIEW api.data_version SET SCHEMA core;
ALTER VIEW core.data_version RENAME TO before_watch_version;
REVOKE SELECT ON core.before_watch_version FROM em_reader,em_demo_reader;
CREATE VIEW api.data_version WITH (security_barrier=true) AS
SELECT v.dataset,'em1-'||left(core.document_content_digest(jsonb_build_array(v.data_version,
    (SELECT jsonb_agg(to_jsonb(r) ORDER BY r.race_id,r.source_id,r.declaration_source,r.locator) FROM api.race_filing r))),24) data_version,
    v.methodology_version FROM core.before_watch_version v;
GRANT SELECT ON api.data_version TO em_reader,em_demo_reader;

DO $$ DECLARE base record; BEGIN
 FOR base IN SELECT tablename FROM pg_tables WHERE schemaname='core' ORDER BY tablename LOOP
  EXECUTE format('CREATE TRIGGER invalidate_watch_files AFTER INSERT OR UPDATE OR DELETE OR TRUNCATE ON core.%I FOR EACH STATEMENT EXECUTE FUNCTION watch.mark_change()',base.tablename);
 END LOOP;
END $$;
CREATE VIEW api.watch_instance WITH (security_barrier=true) AS
SELECT id FROM watch.instance WHERE pg_has_role(current_user,'em_demo_reader','member');
GRANT SELECT ON api.watch_instance TO em_reader,em_demo_reader;
CREATE FUNCTION api.watch_snapshot_current(instance_id uuid,built_snapshot pg_snapshot) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
SELECT pg_has_role(CASE current_setting('role') WHEN 'none' THEN session_user ELSE current_setting('role') END,
                   'em_demo_reader','member')
AND EXISTS(SELECT FROM watch.instance WHERE id=instance_id)
AND NOT EXISTS(SELECT FROM watch.input_change w WHERE w.transaction_id>=pg_snapshot_xmin(built_snapshot)
   AND NOT pg_visible_in_snapshot(w.transaction_id,built_snapshot))
$$;
REVOKE EXECUTE ON FUNCTION api.watch_snapshot_current(uuid,pg_snapshot) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION api.watch_snapshot_current(uuid,pg_snapshot) TO em_demo_reader,em_reader;

-- Minimized feed catalog. A document about a private person is excluded at
-- the same permission boundary as the bounded network download.
CREATE VIEW api.watch_organization WITH (security_barrier=true) AS
WITH docs AS MATERIALIZED (SELECT id,export_allowed FROM api.source WHERE dataset='synthetic')
SELECT e.id,e.name FROM api.entity e JOIN docs n ON n.id=e.name_source_id AND n.export_allowed
JOIN docs t ON t.id=e.type_source_id AND t.export_allowed
WHERE e.dataset='synthetic' AND e.kind='organization' AND NOT EXISTS (
  SELECT FROM api.entity_source l JOIN docs x ON x.id=l.source_id AND NOT x.export_allowed WHERE l.entity_id=e.id);
GRANT SELECT ON api.watch_organization TO em_reader,em_demo_reader;
-- The compiler streams each public record family separately. In particular,
-- no statement materializes every relationship, source and attribute together.
CREATE VIEW api.watch_relationship WITH (security_barrier=true) AS
WITH allowed AS MATERIALIZED (SELECT id FROM api.source WHERE dataset='synthetic' AND export_allowed),
excluded AS MATERIALIZED (
 SELECT DISTINCT c.assertion_id FROM core.citation c LEFT JOIN allowed d ON d.id=c.source_id
 WHERE c.dataset='synthetic' AND d.id IS NULL
)
SELECT r.id,r.subject,r.object,r.predicate,r.source_id,r.locator,
 api.period_start(r.filter_start_period) date_from,api.period_end(r.filter_end_period) date_to
FROM api.relationship r
WHERE r.dataset='synthetic' AND r.source_id IN (SELECT id FROM allowed)
 AND r.id NOT IN (SELECT assertion_id FROM excluded);
CREATE VIEW api.watch_release WITH (security_barrier=true) AS
SELECT r.source_id,r.fact_key,r.first_published_at FROM core.fact_release r
JOIN api.source s ON s.id=r.source_id AND s.dataset='synthetic' AND s.export_allowed
WHERE r.dataset='synthetic';
GRANT SELECT ON api.watch_relationship,api.watch_release TO em_reader,em_demo_reader;
