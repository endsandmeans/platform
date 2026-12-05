-- Each fictional payer status and purpose is confined to its own cited line.
BEGIN;
SELECT pg_advisory_xact_lock(21873003);
CREATE TEMP TABLE diagram_entities(n int, name text, kind text) ON COMMIT DROP;
INSERT INTO diagram_entities VALUES
  (18001,'Mavreno Index','organization'),(18002,'Velmora Register','organization'),(18003,'Talvero Index','organization'),(18004,'Not disclosed','undisclosed_source');
CREATE TEMP TABLE diagram_lines(n int, payer int, recipient int, amount numeric, currency text,
    category text,label text,purpose text,indicator text,payer_status text) ON COMMIT DROP;
INSERT INTO diagram_lines VALUES
  (18101,18001,18002,999,'USD','X1','Index grant','Prepare the fictional index.',NULL,NULL),
  (18102,18001,18003,1,'USD','X2','Publication','Print the synthetic guide.','support',NULL),
  (18103,18002,18003,30,'EUR','X3','Translation','Translate the fictional guide.','oppose',NULL),
  (18104,18004,18002,NULL,'EUR','X4','Reported receipt',NULL,NULL,'not_disclosed');
CREATE OR REPLACE FUNCTION pg_temp.diagram_id(n int) RETURNS uuid LANGUAGE sql IMMUTABLE AS
$$ SELECT lpad(to_hex(n),32,'0')::uuid $$;
INSERT INTO core.entity(dataset,id,kind,name,publishable)
SELECT 'synthetic',pg_temp.diagram_id(n),kind,name,true FROM diagram_entities
WHERE EXISTS(SELECT FROM core.entity WHERE dataset='synthetic' AND id=pg_temp.diagram_id(1)) ON CONFLICT DO NOTHING;
INSERT INTO core.source_record(dataset,id,publisher,source_key,version,original_url,retrieved_at,published_on,
  terms_key,record_cleared,source_kind,original,extraction,transformation)
SELECT 'synthetic',pg_temp.diagram_id(18200),'Fixture register','Fictional diagram register',1,
  'https://example.invalid/diagram-register','2025-05-01T00:00:00Z','2025-04-30','synthetic',true,'primary',
  jsonb_build_object(
    'entities',(SELECT jsonb_object_agg(pg_temp.diagram_id(n),jsonb_build_object('name',name,'type',kind)) FROM diagram_entities),
    'transfer_lines',(SELECT jsonb_object_agg(n::text,to_jsonb(l)) FROM diagram_lines l)),
  'Authored fictional filing','Preserve each reported purpose and payer status on its own line.'
WHERE EXISTS(SELECT FROM core.entity WHERE dataset='synthetic' AND id=pg_temp.diagram_id(18001)) ON CONFLICT DO NOTHING;
INSERT INTO core.entity_source
SELECT s.dataset,pg_temp.diagram_id(e.n),s.id FROM diagram_entities e JOIN core.source_record s
  ON s.dataset='synthetic' AND s.id=pg_temp.diagram_id(18200) ON CONFLICT DO NOTHING;
SELECT core.record_entity_attribute(s.dataset,pg_temp.diagram_id(e.n),v.field,'',
    s.original->'entities'->pg_temp.diagram_id(e.n)::text->>v.field,s.id,
    'entities.'||pg_temp.diagram_id(e.n)||'.'||v.field,0,'documented','accept')
FROM diagram_entities e CROSS JOIN (VALUES('name'),('type')) v(field)
JOIN core.source_record s ON s.dataset='synthetic' AND s.id=pg_temp.diagram_id(18200);
WITH added AS (
  INSERT INTO core.assertion(dataset,id,claim_key,revision,subject,predicate,object,classification,
    attribution,limitations,effective_from,methodology,source_id,locator)
  SELECT s.dataset,pg_temp.diagram_id(n),pg_temp.diagram_id(n),1,pg_temp.diagram_id(payer),'funds',
    pg_temp.diagram_id(recipient),'documented','Fixture register','Purpose belongs to this filing line only.',
    '2025-04-29','1',s.id,'transfer_lines.'||n FROM diagram_lines JOIN core.source_record s
      ON s.dataset='synthetic' AND s.id=pg_temp.diagram_id(18200) ON CONFLICT DO NOTHING RETURNING dataset,id
) SELECT core.record_review(dataset,id,NULL,'accept','synthetic-fixture',1) FROM added;
INSERT INTO core.transfer(dataset,assertion_id,namespace,transaction_key,version,amount,currency,category,booked_on)
SELECT a.dataset,a.id,'diagram-fixture',n::text,1,amount,currency,category,'2025-04-29'
FROM diagram_lines l JOIN core.assertion a ON a.dataset='synthetic' AND a.id=pg_temp.diagram_id(n)
ON CONFLICT DO NOTHING;
COMMIT;
