-- Release identity is built from the same terms and dataset scope as the reader.
-- Record an inexpensive, source-scoped marker when a review changes. Per-target
-- reviews are immutable. Incrementing the count also captures concurrent commits
-- that received their event IDs in the opposite order.
CREATE FUNCTION core.document_content_digest(value jsonb) RETURNS text LANGUAGE sql IMMUTABLE STRICT PARALLEL SAFE AS $$
    SELECT encode(sha256(convert_to(value::text,'UTF8')),'hex')
$$;
ALTER TABLE core.source_record ADD COLUMN content_sha256 text GENERATED ALWAYS AS (core.document_content_digest(original)) STORED;

CREATE FUNCTION core.review_input_hash(r core.claim_review,target uuid) RETURNS bigint LANGUAGE sql IMMUTABLE PARALLEL SAFE AS $$
    SELECT ('x'||left(core.document_content_digest(jsonb_build_array(r.id,target,r.entry_kind,r.entry_locator,
        r.decision,r.rule_name,r.rule_version,r.human_reviewer,r.basis)),16))::bit(64)::bigint
$$;
CREATE TABLE core.source_review_revision (
    dataset core.dataset NOT NULL, source_id uuid NOT NULL, review_count bigint NOT NULL,
    latest_id bigint NOT NULL, review_hash bigint NOT NULL, PRIMARY KEY(dataset,source_id),
    FOREIGN KEY(dataset,source_id) REFERENCES core.source_record
);
INSERT INTO core.source_review_revision
SELECT r.dataset,coalesce(r.source_id,a.source_id,v.source_id),count(*),max(r.id),
    bit_xor(core.review_input_hash(r,coalesce(r.assertion_id,r.source_id,
        core.attribute_reference(v.entity_id,v.attribute,v.series,v.source_id,v.locator))))
FROM core.claim_review r
LEFT JOIN core.assertion a ON (a.dataset,a.id)=(r.dataset,r.assertion_id)
LEFT JOIN core.entity_attribute v ON (v.dataset,v.id)=(r.dataset,r.attribute_id)
GROUP BY r.dataset,coalesce(r.source_id,a.source_id,v.source_id);

CREATE FUNCTION core.mark_reviewed_sources() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    INSERT INTO core.source_review_revision AS current_revision
    SELECT r.dataset,coalesce(r.source_id,a.source_id,v.source_id),count(*),max(r.id),
        bit_xor(core.review_input_hash(r::core.claim_review,coalesce(r.assertion_id,r.source_id,
            core.attribute_reference(v.entity_id,v.attribute,v.series,v.source_id,v.locator))))
    FROM new_reviews r
    LEFT JOIN core.assertion a ON (a.dataset,a.id)=(r.dataset,r.assertion_id)
    LEFT JOIN core.entity_attribute v ON (v.dataset,v.id)=(r.dataset,r.attribute_id)
    GROUP BY r.dataset,coalesce(r.source_id,a.source_id,v.source_id)
    ORDER BY r.dataset,coalesce(r.source_id,a.source_id,v.source_id)
    ON CONFLICT(dataset,source_id) DO UPDATE SET review_count=current_revision.review_count+excluded.review_count,
        latest_id=greatest(current_revision.latest_id,excluded.latest_id),
        review_hash=current_revision.review_hash # excluded.review_hash;
    RETURN NULL;
END $$;
CREATE TRIGGER record_source_review_revision AFTER INSERT ON core.claim_review
REFERENCING NEW TABLE AS new_reviews FOR EACH STATEMENT EXECUTE FUNCTION core.mark_reviewed_sources();

CREATE TABLE core.publication_methodology (
    singleton boolean PRIMARY KEY DEFAULT true CHECK(singleton),
    version text NOT NULL REFERENCES core.methodology
);
INSERT INTO core.publication_methodology(version) VALUES ('1');

CREATE VIEW api.data_version WITH (security_barrier=true) AS
WITH scope AS (SELECT CASE WHEN pg_has_role(current_user,'em_demo_reader','member') THEN 'synthetic'::core.dataset
    ELSE 'public_record'::core.dataset END AS dataset),
docs AS MATERIALIZED (
    SELECT s.id,s.version,s.terms_key,s.checksum_sha256,raw.content_sha256,r.review_count,r.latest_id,r.review_hash FROM api.source s
    JOIN scope ON scope.dataset::text=s.dataset
    JOIN core.source_record raw ON (raw.dataset,raw.id)=(scope.dataset,s.id)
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
GRANT SELECT ON api.data_version TO em_reader,em_demo_reader;
