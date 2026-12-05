BEGIN;
WITH ids AS (SELECT lpad(to_hex(18204),32,'0')::uuid document,lpad(to_hex(18301),32,'0')::uuid race)
INSERT INTO core.source_record(dataset,id,publisher,source_key,version,original_url,retrieved_at,published_on,filed_on,terms_key,record_cleared,source_kind,original,extraction,transformation)
SELECT 'synthetic',document,'Fictional registration and calendar office','Estuary contest filing index',1,'https://example.invalid/race-register',
 '2025-05-12T12:00Z','2025-05-12','2025-05-12','synthetic',true,'primary',
 jsonb_build_object('race_entries',(SELECT jsonb_agg(jsonb_build_object('id',contest.id,'race',contest.name,'candidate_code',contest.candidate,'source',s.id) ORDER BY contest.id,s.id)
 FROM core.source_record s CROSS JOIN (VALUES
   (race,'Fictional Estuary Council','SYN-ESTUARY'),(lpad(to_hex(18302),32,'0')::uuid,'Fictional Upland Council','SYN-UPLAND')
 ) contest(id,name,candidate) WHERE s.dataset='synthetic' AND s.id IN(lpad(to_hex(18200),32,'0')::uuid,lpad(to_hex(18202),32,'0')::uuid))),
 'Authored contest index','The fictional publisher explicitly assigned each listed filing to this contest.'
FROM ids WHERE EXISTS(SELECT FROM core.entity WHERE dataset='synthetic' AND id=lpad(to_hex(18001),32,'0')::uuid)
ON CONFLICT DO NOTHING;
INSERT INTO core.race_filing SELECT d.dataset,(j.item->>'id')::uuid,d.id,j.ordinality-1 FROM core.source_record d
CROSS JOIN LATERAL jsonb_array_elements(d.original->'race_entries') WITH ORDINALITY j(item,ordinality)
WHERE d.dataset='synthetic' AND d.id=lpad(to_hex(18204),32,'0')::uuid ON CONFLICT DO NOTHING;
COMMIT;
