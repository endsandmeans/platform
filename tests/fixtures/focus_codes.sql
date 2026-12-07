-- Only explicitly assigned codes in this fictional register enter the crosswalk.
BEGIN;
SELECT pg_advisory_xact_lock(21873003);
CREATE TEMP TABLE focus_fixture ON COMMIT DROP AS
SELECT e.id, f.code FROM (VALUES (1,'B29'),(2,'A25'),(3,'A26'),(4,'Z99')) f(n,code)
JOIN core.entity e ON e.dataset='synthetic' AND e.id=lpad(to_hex(f.n),32,'0')::uuid;
INSERT INTO core.source_record(dataset,id,publisher,source_key,version,original_url,retrieved_at,
  published_on,terms_key,record_cleared,source_kind,original,extraction,transformation)
SELECT 'synthetic',lpad(to_hex(18500),32,'0')::uuid,'Fictional taxonomy register','NTEE Classification Filing 1',1,
  'https://example.invalid/ntee-assignments','2025-04-01T12:00:00Z','2025-04-01','synthetic',true,'primary',
  jsonb_build_object('assignments',jsonb_object_agg(id::text,code)),
  'Authored fixture','Preserve each publisher-assigned code and its field locator.'
FROM focus_fixture HAVING count(*)>0 ON CONFLICT DO NOTHING;
SELECT core.record_entity_attribute(s.dataset,f.id,'registration_detail','ntee_code',f.code,s.id,
  'assignments.'||f.id,202504,'documented','accept')
FROM focus_fixture f JOIN core.source_record s ON s.dataset='synthetic' AND s.id=lpad(to_hex(18500),32,'0')::uuid;
COMMIT;
