BEGIN;
SELECT pg_advisory_xact_lock(21873005);
CREATE TEMP VIEW incoming AS SELECT /* PAYLOAD */ AS data;
SELECT core.require_source_terms(data->>'terms_key') FROM incoming;
SELECT EXISTS(SELECT FROM core.connector_snapshot s,incoming i WHERE
  (s.source,s.period,s.digest)=(i.data->>'source',i.data->>'period',i.data->>'digest')) AS seen \gset
\if :seen
\else
CREATE TEMP TABLE documents ON COMMIT DROP AS SELECT x.* FROM incoming i
CROSS JOIN LATERAL jsonb_to_recordset(i.data->'documents') x(
  id uuid,source_key text,url text,filed_on date,original jsonb,checksum text,extraction text,transformation text);
ALTER TABLE documents ADD PRIMARY KEY(id), ADD UNIQUE(source_key);
INSERT INTO core.source_record(dataset,id,publisher,source_key,version,original_url,retrieved_at,filed_on,
    terms_key,record_cleared,source_kind,original,checksum_sha256,extraction,transformation)
SELECT 'public_record',d.id,i.data->>'publisher',d.source_key,coalesce((
   SELECT max(s.version) FROM core.source_record s WHERE dataset='public_record'
   AND publisher=i.data->>'publisher' AND s.source_key=d.source_key),0)+1,
   d.url,now(),d.filed_on,i.data->>'terms_key',core.require_source_terms(i.data->>'terms_key'),'primary',d.original,d.checksum,d.extraction,d.transformation
FROM documents d,incoming i WHERE NOT EXISTS(SELECT FROM core.source_record s WHERE s.dataset='public_record' AND s.id=d.id);

CREATE TEMP TABLE organizations ON COMMIT DROP AS SELECT x.* FROM incoming i
CROSS JOIN LATERAL jsonb_to_recordset(i.data->'organizations') x(id uuid,identifier text,name text,source_id uuid);
INSERT INTO core.entity(dataset,id,kind,name,publishable)
SELECT 'public_record',id,'organization',name,true FROM organizations ON CONFLICT DO NOTHING;
INSERT INTO core.external_id SELECT 'public_record','FEC committee ID',identifier,id FROM organizations ON CONFLICT DO NOTHING;
INSERT INTO core.entity_source SELECT 'public_record',id,source_id FROM organizations ON CONFLICT DO NOTHING;

CREATE TEMP TABLE transfers ON COMMIT DROP AS SELECT x.* FROM incoming i
CROSS JOIN LATERAL jsonb_to_recordset(i.data->'transfers') x(
 id uuid,claim_key uuid,payer uuid,payee uuid,primary_id uuid,bulk_id uuid,locator text,bulk_locator text,
 statement text,transaction_key text,amount numeric,booked date);
ALTER TABLE transfers ADD PRIMARY KEY(claim_key), ADD UNIQUE(transaction_key);
WITH added AS (INSERT INTO core.assertion(dataset,id,claim_key,revision,subject,predicate,object,classification,
 statement,attribution,limitations,effective_from,methodology,source_id,locator)
SELECT 'public_record',t.id,t.claim_key,coalesce(last.revision,0)+1,t.payer,'funds',t.payee,'documented',
 t.statement,i.data->>'publisher',i.data->>'limitations',t.booked,'1',t.primary_id,t.locator
FROM transfers t CROSS JOIN incoming i LEFT JOIN LATERAL(
 SELECT a.* FROM core.assertion a WHERE a.dataset='public_record' AND a.claim_key=t.claim_key ORDER BY a.revision DESC LIMIT 1
) last ON true WHERE last.id IS NULL OR NOT EXISTS(SELECT FROM core.transfer prior WHERE (prior.dataset,prior.assertion_id)=(last.dataset,last.id)) OR last.source_id<>t.primary_id
RETURNING dataset,id)
SELECT core.record_review(dataset,id,NULL,'accept','committee-transfer-match',1) FROM added;
INSERT INTO core.transfer(dataset,assertion_id,namespace,transaction_key,version,amount,currency,category,booked_on)
SELECT a.dataset,a.id,i.data->>'namespace',t.transaction_key,a.revision,t.amount,'USD','FEC 24G',t.booked
FROM transfers t JOIN core.assertion a ON a.dataset='public_record' AND a.id=t.id CROSS JOIN incoming i;
INSERT INTO core.citation SELECT 'public_record',a.id,t.bulk_id,'supports',t.bulk_locator FROM transfers t
JOIN core.assertion a ON a.dataset='public_record' AND a.id=t.id;
INSERT INTO core.geography(dataset,assertion_id,place_version_id,role) SELECT 'public_record',a.id,(i.data->>'filing_jurisdiction_version')::uuid,'filing_jurisdiction' FROM transfers t CROSS JOIN incoming i
JOIN core.assertion a ON a.dataset='public_record' AND a.id=t.id;

-- Keep the old assertion and transaction immutable. The standard latest-revision
-- reader excludes the unpublished successor when a claim leaves the checked sample.
WITH added AS (INSERT INTO core.assertion(dataset,id,claim_key,revision,subject,predicate,object,classification,
 statement,attribution,limitations,effective_from,methodology,source_id,locator)
SELECT a.dataset,gen_random_uuid(),a.claim_key,a.revision+1,a.subject,a.predicate,a.object,a.classification,
 a.statement,a.attribution,'Outside the current verified source sample.',a.effective_from,a.methodology,a.source_id,a.locator
FROM core.transfer t JOIN core.assertion a ON (a.dataset,a.id)=(t.dataset,t.assertion_id) CROSS JOIN incoming i
WHERE t.dataset='public_record' AND t.namespace=i.data->>'namespace'
 AND NOT EXISTS(SELECT FROM transfers keep WHERE keep.claim_key=a.claim_key)
 AND NOT EXISTS(SELECT FROM core.assertion later WHERE (later.dataset,later.claim_key)=(a.dataset,a.claim_key) AND later.revision>a.revision)
RETURNING dataset,id)
SELECT core.record_review(dataset,id,NULL,'hold','committee-transfer-retirement',1) FROM added;

INSERT INTO core.connector_snapshot(source,period,digest,source_hashes,eligible_count,sampled_count,verified_count)
SELECT data->>'source',data->>'period',data->>'digest',data->'hashes',(data->>'eligible')::integer,
 (data->>'sampled')::integer,(SELECT count(*) FROM transfers) FROM incoming;
INSERT INTO core.import_run(dataset,source,period,jurisdiction,archive_sha256,sample_rule,eligible_count,selected_count,terms_key)
SELECT 'public_record',data->>'source',data->>'period',data->>'jurisdiction',data->'hashes'->>'transactions',data->>'rule',
 (data->>'eligible')::integer,(SELECT count(*) FROM transfers),data->>'terms_key' FROM incoming
ON CONFLICT(dataset,source,archive_sha256,sample_rule) DO UPDATE SET
 eligible_count=excluded.eligible_count,selected_count=excluded.selected_count,imported_at=now();
\endif
COMMIT;
