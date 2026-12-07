-- Independent, authored synthetic roster and spending filings. Each line has
-- its own publisher key and can be amended or withdrawn separately.
BEGIN;
WITH filings(n, contest, title, fields) AS (VALUES
  (1,18301,'Candidate Filing A','{"record_type":"contest_candidate","office":"House","state":"VT","district":"00","cycle":"2026","candidate_id":"SYN-A","candidate_name":"Candidate A","party":"Party A"}'::jsonb),
  (2,18301,'Candidate Filing B','{"record_type":"contest_candidate","office":"House","state":"VT","district":"00","cycle":"2026","candidate_id":"SYN-B","candidate_name":"Candidate B","party":"Party B"}'),
  (3,18302,'Candidate Filing C','{"record_type":"contest_candidate","office":"House","state":"ME","district":"02","cycle":"2026","candidate_id":"SYN-C","candidate_name":"Candidate C"}'),
  (4,18301,'Expenditure Filing 1',jsonb_build_object('record_type','schedule_e','line_id','EX-01','candidate_id','SYN-A','support_oppose','S','spender',lpad(to_hex(18001),32,'0')::uuid,'amount','41.25','currency','USD')),
  (5,18301,'Expenditure Filing 2',jsonb_build_object('record_type','schedule_e','line_id','EX-02','candidate_id','SYN-B','support_oppose','O','spender',lpad(to_hex(18001),32,'0')::uuid,'amount','10.10','currency','USD')),
  (6,18301,'Expenditure Filing 3',jsonb_build_object('record_type','schedule_e','line_id','EX-03','candidate_id','SYN-A','support_oppose','O','spender',lpad(to_hex(18002),32,'0')::uuid,'amount','15.20','currency','USD')),
  (7,18301,'Spending Control 1','{"record_type":"contest_control","currency":"USD","amount":"66.55"}'),
  (8,18301,'Election Result 1','{"record_type":"contest_result","candidate_id":"SYN-B","event":"Certified elected","event_day":"2026-11-17"}')
)
INSERT INTO core.source_record(dataset,id,publisher,source_key,version,original_url,retrieved_at,published_on,filed_on,terms_key,record_cleared,source_kind,original,extraction,transformation)
SELECT 'synthetic',lpad(to_hex(19000+n),32,'0')::uuid,'Fictional contest register',title,1,
       'https://example.invalid/contest/filings/'||n,'2026-11-18T12:00Z','2026-11-18','2026-11-18','synthetic',true,'primary',
       fields||jsonb_build_object('contest_id',lpad(to_hex(contest),32,'0')::uuid),'Authored synthetic filings','The contest, candidate and position come from publisher fields.'
FROM filings WHERE EXISTS(SELECT FROM core.entity WHERE dataset='synthetic' AND id=lpad(to_hex(18001),32,'0')::uuid)
ON CONFLICT DO NOTHING;
COMMIT;
