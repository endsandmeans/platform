-- Registration and calendar facts are authored inputs to the synthetic reader.
-- Publication uses the ordinary reviewed attribute and filing locator.
BEGIN;
SELECT pg_advisory_xact_lock(21873003);
CREATE TEMP TABLE comparison_facts ON COMMIT DROP AS
SELECT e.id, input.field,input.value FROM (VALUES
  (18001,'organization_class','committee'),(18002,'organization_class','committee'),
  (18003,'organization_class','foundation'),(18001,'jurisdiction','Fictional Estuary'),
  (18002,'jurisdiction','Fictional Estuary'),(18003,'jurisdiction','Fictional Estuary'),
  (18001,'formation','2025-04-01'),(18002,'formation','2010-04-01'),
  (18001,'scheduled_election','2025-05-06'),(18002,'scheduled_election','2025-05-06'),
  (18001,'report_due','2025-05-12'),(18002,'report_due','2025-05-12'),
  (18001,'candidate_supported','Mavren Vale'),(18002,'candidate_opposed','Mavren Vale')
) input(n,field,value) JOIN core.entity e ON e.dataset='synthetic' AND e.id=lpad(to_hex(input.n),32,'0')::uuid;
INSERT INTO core.source_record(dataset,id,publisher,source_key,version,original_url,retrieved_at,published_on,
  filed_on,terms_key,record_cleared,source_kind,original,extraction,transformation)
SELECT 'synthetic',lpad(to_hex(18201),32,'0')::uuid,'Fictional registration and calendar office','Synthetic registration and calendar',1,
  'https://example.invalid/registration-calendar','2025-04-01T12:00:00Z','2025-04-01','2025-04-01','synthetic',true,'primary',
  jsonb_build_object('registration',jsonb_object_agg(id::text||'/'||field,value)),
  'Authored fictional filing','Exact source-defined registration and official calendar fields.'
FROM comparison_facts HAVING count(*)>0 ON CONFLICT DO NOTHING;
SELECT core.record_entity_attribute(s.dataset,f.id,'registration_detail',f.field,f.value,s.id,
  'registration.'||f.id||'/'||f.field,202504,'documented','accept')
FROM comparison_facts f JOIN core.source_record s ON s.dataset='synthetic' AND s.id=lpad(to_hex(18201),32,'0')::uuid;
COMMIT;
