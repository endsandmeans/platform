-- Independent fictional filing and release events. Nothing here is inferred from retrieval.
BEGIN;
CREATE OR REPLACE FUNCTION pg_temp.disclosure_id(n int) RETURNS uuid LANGUAGE sql IMMUTABLE AS
$$ SELECT lpad(to_hex(n),32,'0')::uuid $$;
INSERT INTO core.source_record(dataset,id,publisher,source_key,version,original_url,retrieved_at,published_on,filed_on,terms_key,record_cleared,source_kind,original,extraction,transformation)
SELECT 'synthetic',pg_temp.disclosure_id(18202),'Fictional registration and calendar office','Fictional later receipt',1,
  'https://example.invalid/later-receipt','2025-05-13T09:00:00Z','2025-05-13','2025-05-13','synthetic',true,'primary',
  '{"receipt":{"amount":"1000","currency":"USD","earlier_report_line":"transfer_lines.18101"}}',
  'Authored fictional receipt','Retain the filed reference to the earlier spending line.'
WHERE EXISTS (SELECT FROM core.entity WHERE dataset='synthetic' AND id=pg_temp.disclosure_id(18001)) ON CONFLICT DO NOTHING;
WITH added AS (
 INSERT INTO core.assertion(dataset,id,claim_key,revision,subject,predicate,object,classification,attribution,limitations,effective_from,methodology,source_id,locator)
 SELECT dataset,pg_temp.disclosure_id(18105),pg_temp.disclosure_id(18105),1,pg_temp.disclosure_id(18003),'funds',pg_temp.disclosure_id(18001),'documented',
   publisher,'Timing records the filing sequence only.','2025-04-28','1',id,'receipt' FROM core.source_record
 WHERE dataset='synthetic' AND id=pg_temp.disclosure_id(18202) ON CONFLICT DO NOTHING RETURNING dataset,id
) SELECT core.record_review(dataset,id,NULL,'accept','synthetic-fixture',1) FROM added;
INSERT INTO core.transfer(dataset,assertion_id,namespace,transaction_key,version,amount,currency,category,booked_on)
SELECT dataset,id,'disclosure-fixture','late-receipt',1,1000,'USD','transfer','2025-04-28' FROM core.assertion WHERE dataset='synthetic' AND id=pg_temp.disclosure_id(18105)
ON CONFLICT DO NOTHING;
CREATE TEMP TABLE synthetic_clock ON COMMIT DROP AS
SELECT s.dataset,s.id,v.filed::timestamptz filed,v.released::timestamptz released FROM (VALUES
 (18200,'2025-04-30T16:00:00Z','2025-05-01T11:00:00Z'),
 (18201,'2025-04-01T08:00:00Z','2025-04-02T09:00:00Z'),
 (18202,'2025-05-13T08:00:00Z','2025-05-15T09:00:00Z')
) v(n,filed,released) JOIN core.source_record s ON s.id=pg_temp.disclosure_id(n) AND s.dataset='synthetic';
INSERT INTO core.filing_clock SELECT dataset,id,filed,'Fictional receipt header' FROM synthetic_clock ON CONFLICT DO NOTHING;
INSERT INTO core.fact_release
SELECT dataset,id,'source',released FROM synthetic_clock
UNION ALL SELECT c.dataset,c.id,'attribute/'||core.attribute_reference(a.entity_id,a.attribute,a.series,a.source_id,a.locator),c.released
FROM core.entity_attribute a JOIN synthetic_clock c ON (c.dataset,c.id)=(a.dataset,a.source_id)
UNION ALL SELECT c.dataset,c.id,'assertion/'||a.id,c.released FROM core.assertion a JOIN synthetic_clock c ON (c.dataset,c.id)=(a.dataset,a.source_id)
ON CONFLICT DO NOTHING;
INSERT INTO core.disclosure_reference SELECT dataset,pg_temp.disclosure_id(18101),pg_temp.disclosure_id(18105),id,'receipt.earlier_report_line'
FROM synthetic_clock WHERE id=pg_temp.disclosure_id(18202) ON CONFLICT DO NOTHING;
COMMIT;
