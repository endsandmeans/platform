-- A fictional primary source explicitly names the two declared efforts. Membership
-- rows alone never declare an effort. Reapply safely when upgrading existing fixtures.
BEGIN;
SELECT pg_advisory_xact_lock(21873003);
CREATE TEMP TABLE declared_fixture ON COMMIT DROP AS
SELECT e.id,e.name,v.declaration FROM (VALUES
 ('00000000-0000-0000-0000-000000000005'::uuid,'Research Campaign A is a fictional research initiative.'),
 ('00000000-0000-0000-0000-000000000006'::uuid,'Advocacy Campaign A is a fictional advocacy initiative.')
) v(id,declaration) JOIN core.entity e ON e.dataset='synthetic' AND e.id=v.id AND e.kind='campaign';
INSERT INTO core.source_record(dataset,id,publisher,source_key,version,original_url,retrieved_at,published_on,
 terms_key,record_cleared,source_kind,original,extraction,transformation)
SELECT 'synthetic','00000000-0000-0000-0000-000000000069','Fixture register','Campaign Declaration 1',1,
 'https://example.invalid/declarations','2025-05-01T00:00:00Z','2025-04-30','synthetic',true,'primary',
 jsonb_object_agg(id::text,declaration),'Authored fictional declaration register','Exact declaration text, keyed by entity ID.'
FROM declared_fixture HAVING count(*)>0 ON CONFLICT DO NOTHING;
INSERT INTO core.campaign_declaration SELECT 'synthetic',id,'00000000-0000-0000-0000-000000000069',
 'Declaration for '||name,declaration FROM declared_fixture ON CONFLICT DO NOTHING;
INSERT INTO core.entity_source SELECT 'synthetic',id,'00000000-0000-0000-0000-000000000069' FROM declared_fixture ON CONFLICT DO NOTHING;
COMMIT;
