-- The policy mirror is initially closed. Setup installs the checksummed manifests
-- after applying migrations. Flags survive replaying the same manifest.
CREATE TABLE core.source_terms (
    terms_key text PRIMARY KEY,
    policy jsonb NOT NULL DEFAULT '{}',
    flagged boolean NOT NULL DEFAULT false,
    observed_digest text,
    CHECK (policy='{}' OR (policy->>'key'=terms_key AND policy ?& ARRAY[
      'scope','terms_url','saved_copy','sha256','license_name','attribution','allow_display',
      'allow_export','allow_redistribution','personal_data','commercial_use','rate_limits',
      'review_level','reviewer','review_date','requires_legal_review','open_questions']))
);
INSERT INTO core.source_terms(terms_key) VALUES ('fec'),('irs'),('synthetic'),('unreviewed');
CREATE VIEW core.admitted_terms AS SELECT terms_key,policy FROM core.source_terms
WHERE NOT flagged AND (
  (terms_key='synthetic' AND policy->>'review_level'='demonstration')
  OR (terms_key<>'synthetic' AND nullif(policy->>'reviewer','') IS NOT NULL
       AND nullif(policy->>'review_date','') IS NOT NULL
       AND (policy->>'review_level'='legal' OR
         (policy->>'review_level'='founder' AND (policy->>'requires_legal_review')::boolean=false)))
);
CREATE FUNCTION core.require_source_terms(source_key text) RETURNS boolean
LANGUAGE plpgsql AS $$
BEGIN
    PERFORM 1 FROM core.source_terms WHERE terms_key=source_key FOR SHARE;
    IF NOT EXISTS(SELECT FROM core.admitted_terms WHERE terms_key=source_key) THEN
        RAISE EXCEPTION 'Source terms for % are missing, changed or awaiting required review',source_key;
    END IF;
    RETURN true;
END $$;
ALTER TABLE core.source_record ADD COLUMN terms_key text REFERENCES core.source_terms;
ALTER TABLE core.source_record DISABLE TRIGGER source_history;
UPDATE core.source_record SET terms_key=CASE WHEN dataset='synthetic' THEN 'synthetic'
    WHEN publisher='Federal Election Commission' THEN 'fec'
    WHEN publisher='Internal Revenue Service' THEN 'irs' ELSE 'unreviewed' END;
ALTER TABLE core.source_record ENABLE TRIGGER source_history;
ALTER TABLE core.source_record ALTER COLUMN terms_key SET NOT NULL;
ALTER TABLE core.source_record ADD CHECK ((dataset='synthetic')=(terms_key='synthetic'));
ALTER TABLE core.source_record RENAME COLUMN redistributable TO record_cleared;
ALTER TABLE core.import_run ADD COLUMN terms_key text REFERENCES core.source_terms;
UPDATE core.import_run SET terms_key=CASE WHEN dataset='synthetic' THEN 'synthetic'
  WHEN source IN ('fec','fec-committee-transfers') THEN 'fec' WHEN source='irs' THEN 'irs' ELSE 'unreviewed' END;
ALTER TABLE core.import_run ALTER COLUMN terms_key SET NOT NULL;
CREATE FUNCTION core.guard_source_insert() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    PERFORM core.require_source_terms(NEW.terms_key);
    RETURN NEW;
END $$;
CREATE TRIGGER source_terms_gate BEFORE INSERT ON core.source_record
    FOR EACH ROW EXECUTE FUNCTION core.guard_source_insert();
CREATE OR REPLACE VIEW api.source WITH (security_barrier=true) AS
SELECT s.dataset::text,s.id,s.publisher,s.source_key,s.version,s.original_url,s.retrieved_at,
       s.published_on,s.filed_on,t.policy->>'license_name' AS license,s.source_kind,s.extraction,s.transformation,s.checksum_sha256,
       CASE WHEN s.dataset='public_record' AND s.publisher='Federal Election Commission'
                 AND s.original->>'SCHEDULE_B_SUB_ID' ~ '^[0-9]{1,20}$'
         THEN 'https://api.open.fec.gov/v1/schedules/schedule_b/'||(s.original->>'SCHEDULE_B_SUB_ID')||'/?api_key=DEMO_KEY' END publisher_item_url,
       t.terms_key,t.policy->>'attribution' attribution,t.policy->>'terms_url' terms_url,
       (t.policy->>'allow_export')::boolean AND (t.policy->>'allow_redistribution')::boolean AS export_allowed
FROM core.source_record s JOIN core.admitted_terms t USING(terms_key)
WHERE s.record_cleared AND (t.policy->>'allow_display')::boolean AND s.dataset=CASE
    WHEN pg_has_role(current_user,'em_demo_reader','member') THEN 'synthetic'::core.dataset
    ELSE 'public_record'::core.dataset END;
ALTER TABLE core.source_record DROP COLUMN license;

CREATE OR REPLACE VIEW api.entity WITH (security_barrier=true) AS
SELECT e.dataset::text,e.id,e.kind,e.name FROM core.entity e
WHERE e.publishable AND e.dataset=CASE WHEN pg_has_role(current_user,'em_demo_reader','member')
    THEN 'synthetic'::core.dataset ELSE 'public_record'::core.dataset END
AND ((e.dataset='synthetic' AND EXISTS(SELECT FROM core.admitted_terms t WHERE terms_key='synthetic' AND (policy->>'allow_display')::boolean))
 OR (e.dataset='public_record' AND EXISTS(SELECT FROM core.entity_source x JOIN api.source s
      ON (s.dataset,s.id)=(x.dataset::text,x.source_id) WHERE (x.dataset,x.entity_id)=(e.dataset,e.id))
    AND NOT EXISTS(SELECT FROM core.entity_source x WHERE (x.dataset,x.entity_id)=(e.dataset,e.id)
      AND NOT EXISTS(SELECT FROM api.source s WHERE (s.dataset,s.id)=(x.dataset::text,x.source_id)))));
CREATE OR REPLACE VIEW api.coverage WITH (security_barrier=true) AS
SELECT i.dataset::text,i.source,i.period,i.jurisdiction,i.archive_sha256,i.sample_rule,i.eligible_count,i.selected_count,i.imported_at
FROM core.import_run i JOIN core.admitted_terms t USING(terms_key)
WHERE (t.policy->>'allow_display')::boolean AND i.dataset=CASE WHEN pg_has_role(current_user,'em_demo_reader','member')
    THEN 'synthetic'::core.dataset ELSE 'public_record'::core.dataset END;
