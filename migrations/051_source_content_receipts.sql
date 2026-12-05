-- Keep the publisher row type writable for callers that append a version by copying
-- a complete source record. Generated fields belong to the separate receipt.
CREATE TABLE core.source_content (
    dataset core.dataset NOT NULL, source_id uuid NOT NULL, content_sha256 text NOT NULL,
    PRIMARY KEY(dataset,source_id), FOREIGN KEY(dataset,source_id) REFERENCES core.source_record
);
INSERT INTO core.source_content SELECT dataset,id,content_sha256 FROM core.source_record;
CREATE FUNCTION core.record_source_content() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    INSERT INTO core.source_content SELECT dataset,id,core.document_content_digest(original) FROM new_documents;
    RETURN NULL;
END $$;
CREATE TRIGGER record_source_content AFTER INSERT ON core.source_record
REFERENCING NEW TABLE AS new_documents FOR EACH STATEMENT EXECUTE FUNCTION core.record_source_content();

CREATE OR REPLACE VIEW api.data_version WITH (security_barrier=true) AS
WITH scope AS (SELECT CASE WHEN pg_has_role(current_user,'em_demo_reader','member') THEN 'synthetic'::core.dataset
    ELSE 'public_record'::core.dataset END AS dataset),
docs AS MATERIALIZED (
    SELECT s.id,s.version,s.terms_key,s.checksum_sha256,raw.content_sha256,r.review_count,r.latest_id,r.review_hash FROM api.source s
    JOIN scope ON scope.dataset::text=s.dataset
    JOIN core.source_content raw ON (raw.dataset,raw.source_id)=(scope.dataset,s.id)
    LEFT JOIN core.source_review_revision r ON (r.dataset,r.source_id)=(scope.dataset,s.id)
), stamps AS (
    SELECT 'document' AS kind,id::text AS key,jsonb_build_array(version,terms_key,checksum_sha256,content_sha256,review_count,latest_id,review_hash) AS value FROM docs
    UNION ALL SELECT 'import',source||'/'||archive_sha256||'/'||sample_rule,to_jsonb(r)-'imported_at' FROM api.coverage r
    UNION ALL SELECT 'terms',t.terms_key,t.policy FROM core.admitted_terms t WHERE t.terms_key IN (SELECT terms_key FROM docs)
    UNION ALL SELECT 'method',m.version,to_jsonb(m.description) FROM core.methodology m JOIN core.publication_methodology USING(version)
    UNION ALL SELECT 'templates',version::text,to_jsonb(version) FROM api.claim_templates
    UNION ALL SELECT 'geography',version_id::text,to_jsonb(g) FROM api.geographic_reference g
    UNION ALL SELECT 'redirect',origin::text,to_jsonb(survivor) FROM api.entity_redirect
    UNION ALL SELECT 'suppression',e.kind||'/'||e.family::text,to_jsonb(max(e.revision))
        FROM core.suppression_event e JOIN scope USING(dataset)
        WHERE EXISTS (SELECT FROM docs) AND (
           (e.kind='source' AND e.target_id IN (SELECT id FROM docs))
        OR (e.kind='entity' AND EXISTS (SELECT FROM core.entity_source x JOIN docs d ON x.source_id=d.id
                WHERE (x.dataset,x.entity_id)=(e.dataset,e.target_id)))
        OR (e.kind='assertion' AND EXISTS (SELECT FROM core.assertion a JOIN docs d ON a.source_id=d.id
                WHERE (a.dataset,a.claim_key)=(e.dataset,e.family)))
        OR (e.kind='attribute' AND EXISTS (SELECT FROM core.entity_attribute a JOIN docs d ON a.source_id=d.id
                WHERE a.dataset=e.dataset AND core.attribute_reference(a.entity_id,a.attribute,a.series,a.source_id,a.locator)=e.target_id)))
        GROUP BY e.kind,e.family
)
SELECT scope.dataset::text AS dataset,'em1-'||substr(encode(sha256(convert_to(
    jsonb_build_array(scope.dataset,(SELECT string_agg(encode(sha256(convert_to(jsonb_build_array(kind,key,value)::text,'UTF8')),'hex'),
        '' ORDER BY kind COLLATE "C",key COLLATE "C",value) FROM stamps))::text,'UTF8')),'hex'),1,24) AS data_version,
    (SELECT version FROM core.publication_methodology) AS methodology_version
FROM scope;

ALTER TABLE core.source_record DROP COLUMN content_sha256;
