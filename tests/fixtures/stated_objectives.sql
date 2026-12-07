-- The source register explicitly identifies each subject and records its full answer.
BEGIN;
SELECT pg_advisory_xact_lock(21873003);
CREATE TEMP TABLE objective_fixture ON COMMIT DROP AS
SELECT e.id,v.entry || jsonb_build_object('subject_uuid',e.id) AS entry
FROM (VALUES
    ('00000000-0000-0000-0000-000000000001'::uuid,'{"statement":"We maintain the fictional tidal archive in its original order."}'::jsonb),
    ('00000000-0000-0000-0000-000000000002'::uuid,'{"assigned_code":"SR-8","code_label":"Register access","code_definition":"The register assigns this code to projects that publish a finding aid."}'::jsonb),
    ('00000000-0000-0000-0000-000000000003'::uuid,'{"disclosure":"Not disclosed"}'::jsonb)
) v(id,entry) JOIN core.entity e ON e.dataset='synthetic' AND e.id=v.id;
INSERT INTO core.source_record(dataset,id,publisher,source_key,version,original_url,retrieved_at,published_on,
    terms_key,record_cleared,source_kind,original,extraction,transformation)
SELECT 'synthetic','00000000-0000-0000-0000-00000000006a','Fixture register','Objective Declaration 1',1,
 'https://example.invalid/objectives','2025-05-01T00:00:00Z','2025-04-30','synthetic',true,'primary',
 jsonb_build_object('objective_entries',jsonb_agg(entry ORDER BY id)),'Authored fictional register',
 'Verbatim text and publisher codes from the subject entry.'
FROM objective_fixture HAVING count(*)=3 ON CONFLICT DO NOTHING;
COMMIT;
