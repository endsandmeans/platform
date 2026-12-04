BEGIN;
SELECT pg_advisory_xact_lock(21873003);
INSERT INTO core.source_record(dataset,id,publisher,source_key,version,original_url,retrieved_at,published_on,
    terms_key,record_cleared,source_kind,original,extraction,transformation)
SELECT 'synthetic',v.id,v.publisher,v.key,1,'https://example.invalid/'||v.key,'2025-05-01T00:00:00Z',
 '2025-04-30','synthetic',true,v.kind,v.original,'Authored fictional register','Exact event or beneficiary entry.'
FROM (VALUES
 ('00000000-0000-0000-0000-00000000006d'::uuid,'Fictional civic register','civic-decisions','primary',
  '{"official_events":[{"subject_ids":["00000000-0000-0000-0000-000000000002","00000000-0000-0000-0000-000000000005"],"event_type":"contract_award","occurred_on":"2025-04-24","description":"The fictional register recorded an award for the finding-aid catalog."},{"subject_ids":["00000000-0000-0000-0000-000000000002"],"event_type":"vote","occurred_on":"2025-03-02","description":"The fictional council recorded its vote on the archive index."}]}'::jsonb),
 ('00000000-0000-0000-0000-00000000006e'::uuid,'Fictional register bulletin','archive-bulletin','secondary',
  '{"beneficiary_statements":[{"beneficiary_id":"00000000-0000-0000-0000-000000000002","from_id":"00000000-0000-0000-0000-000000000005","relationship":"potentially_benefits_from","statement":"Orvindle Relay may benefit from the fictional initiative’s catalog subscription."}]}'::jsonb)
) v(id,publisher,key,kind,original)
WHERE EXISTS (SELECT FROM core.entity WHERE dataset='synthetic' AND id='00000000-0000-0000-0000-000000000002')
ON CONFLICT DO NOTHING;
COMMIT;
