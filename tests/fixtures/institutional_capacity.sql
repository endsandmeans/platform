-- This fictional appointment record supplies the director's institutional capacity.
BEGIN;
SELECT pg_advisory_xact_lock(21873003);
INSERT INTO core.source_record(dataset,id,publisher,source_key,version,original_url,retrieved_at,published_on,
    terms_key,record_cleared,source_kind,original,extraction,transformation)
SELECT 'synthetic','00000000-0000-0000-0000-000000000072','Fixture register','Appointment Filing 1',1,
    'https://example.invalid/appointments','2025-05-01T00:00:00Z','2025-04-30','synthetic',true,'primary',
    jsonb_build_object('public_capacity',jsonb_build_object('person',p.id,'institution',i.id,'role','Director')),
    'Authored fictional appointment','Exact role at the source field'
FROM core.entity p JOIN core.entity i ON i.dataset=p.dataset AND i.id='00000000-0000-0000-0000-000000000002'
WHERE p.dataset='synthetic' AND p.id='00000000-0000-0000-0000-000000000007' ON CONFLICT DO NOTHING;
INSERT INTO core.synthetic_shared_document
SELECT dataset,id FROM core.source_record WHERE dataset='synthetic' AND publisher='Fixture register'
    AND id IN ('00000000-0000-0000-0000-000000000065',
               '00000000-0000-0000-0000-000000000066',
               '00000000-0000-0000-0000-000000000071')
ON CONFLICT DO NOTHING;
SELECT core.record_entity_attribute(s.dataset,(s.original#>>'{public_capacity,person}')::uuid,'leadership_role',
    s.original#>>'{public_capacity,institution}',s.original#>>'{public_capacity,role}',s.id,'public_capacity.role',2025,'documented','accept')
FROM core.source_record s WHERE dataset='synthetic' AND id='00000000-0000-0000-0000-000000000072';
COMMIT;
