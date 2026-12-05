SELECT pg_advisory_xact_lock(21873005);
CREATE TEMP VIEW incoming AS SELECT data FROM import_stage WHERE section='release';
SELECT core.require_import_scope(data->>'terms_key',30,true) FROM incoming;
CREATE TEMP TABLE staged_register ON COMMIT DROP AS
SELECT r.* FROM import_stage s CROSS JOIN LATERAL jsonb_to_record(s.data) AS r(
    sample_position integer,source_key text,identifier text,name text,original jsonb,entity_id uuid,record_id uuid,filing_id uuid,
    claim_key uuid,claim_id uuid,filing_kind text,filing_name text,predicate text)
WHERE section='records';
ALTER TABLE staged_register ADD PRIMARY KEY(record_id), ADD UNIQUE(source_key);
INSERT INTO core.entity(dataset,id,kind,name,publishable)
SELECT 'public_record',entity_id,'organization',name,true FROM staged_register ORDER BY sample_position ON CONFLICT DO NOTHING;
INSERT INTO core.external_id SELECT 'public_record',i.data->>'namespace',r.identifier,r.entity_id
FROM staged_register r,incoming i ON CONFLICT DO NOTHING;
INSERT INTO core.source_record(dataset,id,publisher,source_key,version,original_url,retrieved_at,terms_key,
    record_cleared,source_kind,original,checksum_sha256,extraction,transformation)
SELECT 'public_record',r.record_id,i.data->>'publisher',r.source_key,coalesce((
    SELECT max(version) FROM core.source_record WHERE dataset='public_record' AND publisher=i.data->>'publisher' AND source_key=r.source_key),0)+1,
    i.data->>'url',now(),i.data->>'terms_key',true,'primary',r.original,i.data->>'digest',i.data->>'record_type',
    'Allowlisted organization fields; archive SHA-256'
FROM staged_register r,incoming i ON CONFLICT(dataset,id) DO NOTHING;
INSERT INTO core.entity(dataset,id,kind,name,publishable)
SELECT 'public_record',filing_id,filing_kind,filing_name,true FROM staged_register ON CONFLICT DO NOTHING;
INSERT INTO core.entity_source
SELECT 'public_record',e.id,r.record_id FROM staged_register r
CROSS JOIN LATERAL (VALUES (r.entity_id,1),(r.filing_id,2)) e(id,position)
ORDER BY r.sample_position,e.position ON CONFLICT DO NOTHING;
WITH added AS (
    INSERT INTO core.assertion(dataset,id,claim_key,revision,subject,predicate,object,classification,attribution,limitations,
        methodology,source_id,locator,partial_from)
    SELECT 'public_record',r.claim_id,r.claim_key,s.version,r.entity_id,r.predicate,r.filing_id,'documented',s.publisher,
        'Index or registration entry only. A transaction, objective or coordinated campaign requires separate evidence.',
        '1',s.id,r.source_key,s.partial_filing
    FROM staged_register r JOIN core.source_record s ON s.dataset='public_record' AND s.id=r.record_id
    ON CONFLICT(dataset,id) DO NOTHING RETURNING dataset,id
) SELECT core.record_review(dataset,id,NULL,'accept','organization-register',1) FROM added;
INSERT INTO core.geography(dataset,assertion_id,place_version_id,role)
SELECT 'public_record',r.claim_id,(i.data->>'filing_jurisdiction_version')::uuid,'filing_jurisdiction'
FROM staged_register r,incoming i ON CONFLICT DO NOTHING;
INSERT INTO core.import_run(dataset,source,period,jurisdiction,archive_sha256,sample_rule,eligible_count,selected_count,terms_key)
SELECT 'public_record',data->>'source',data->>'period',data->>'jurisdiction',data->>'digest',data->>'rule',
    (data->>'eligible')::integer,(SELECT count(*) FROM staged_register),data->>'terms_key' FROM incoming
ON CONFLICT(dataset,source,archive_sha256,sample_rule) DO UPDATE SET
    eligible_count=excluded.eligible_count,selected_count=excluded.selected_count,imported_at=now()
WHERE (core.import_run.eligible_count,core.import_run.selected_count)
    IS DISTINCT FROM (excluded.eligible_count,excluded.selected_count);
