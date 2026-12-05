-- Fictional participant receipts with precomputed, disposable-key codes.
-- Raw matching fields and the authoring key are absent from the fixture.
BEGIN;
CREATE OR REPLACE FUNCTION pg_temp.party_id(n int) RETURNS uuid LANGUAGE sql IMMUTABLE AS
$$ SELECT lpad(to_hex(n),32,'0')::uuid $$;
CREATE TEMP TABLE party_lines(n int,committee uuid,role text,key_version int,code bytea,organization uuid,amount numeric,currency text) ON COMMIT DROP;
INSERT INTO party_lines VALUES
(1,pg_temp.party_id(18001),'treasurer',1,decode('6178e2478fac88c617081f671e14c06cd5e342b0a8e1e04105a3d941a3e9d4ad','hex'),NULL,NULL,NULL),
(2,pg_temp.party_id(18002),'treasurer',1,decode('6178e2478fac88c617081f671e14c06cd5e342b0a8e1e04105a3d941a3e9d4ad','hex'),NULL,NULL,NULL),
(3,pg_temp.party_id(18001),'address',1,decode('4734e3b6c7ee2c1eec8d857f75b780d1368fccf8cec55f99a9f3f89c61e89612','hex'),NULL,NULL,NULL),
(4,pg_temp.party_id(18002),'address',1,decode('4734e3b6c7ee2c1eec8d857f75b780d1368fccf8cec55f99a9f3f89c61e89612','hex'),NULL,NULL,NULL),
(5,pg_temp.party_id(18001),'custodian',1,decode('79ec6f036f07644cb4189b0a57055c469dc3f06657c581dab6b52ae0c1a56326','hex'),NULL,NULL,NULL),
(6,pg_temp.party_id(18001),'bank',NULL,NULL,pg_temp.party_id(18003),NULL,NULL),
(7,pg_temp.party_id(18002),'bank',NULL,NULL,pg_temp.party_id(18003),NULL,NULL),
(8,pg_temp.party_id(18001),'expenditure_payee',NULL,NULL,pg_temp.party_id(18003),NULL,NULL),
(9,pg_temp.party_id(18002),'expenditure_payee',NULL,NULL,pg_temp.party_id(18003),NULL,NULL),
(10,pg_temp.party_id(18001),'disbursement_payee',1,decode('f7381732b7190a9bd08d18f0bd2f24af2086348487c1fc6c6678173711ba110d','hex'),NULL,NULL,NULL),
(11,pg_temp.party_id(18002),'disbursement_payee',1,decode('f7381732b7190a9bd08d18f0bd2f24af2086348487c1fc6c6678173711ba110d','hex'),NULL,NULL,NULL),
(12,pg_temp.party_id(18001),'contributor',1,decode('e8c2506120d33730a811e29d91d738eff588c7772654d520e9570cb89eac1616','hex'),NULL,30,'USD'),
(13,pg_temp.party_id(18001),'contributor',1,decode('e8c2506120d33730a811e29d91d738eff588c7772654d520e9570cb89eac1616','hex'),NULL,20,'USD'),
(14,pg_temp.party_id(18001),'contributor',1,decode('0ea77bf0143fca1446c1f1330e976d14924c3f01b114f6a4a673ba4711c1e997','hex'),NULL,15,'USD'),
(15,pg_temp.party_id(18001),'contributor',1,decode('82e78bc3c972cc707046c4064722fa7f21784d49c64fe44744cee554956c9c06','hex'),NULL,35,'USD'),
(16,pg_temp.party_id(18002),'contributor',1,decode('e8c2506120d33730a811e29d91d738eff588c7772654d520e9570cb89eac1616','hex'),NULL,25,'USD'),
(17,pg_temp.party_id(18002),'contributor',1,decode('0ea77bf0143fca1446c1f1330e976d14924c3f01b114f6a4a673ba4711c1e997','hex'),NULL,75,'USD');
CREATE TEMP TABLE identifier_lines(n int,entity int,namespace text,identifier text) ON COMMIT DROP;
INSERT INTO identifier_lines VALUES
 (18,18001,'FEC committee ID','C99018001'),(19,18002,'State registration:ZZ','EM-18002'),
 (20,18003,'SEC CIK','0000018003'),(21,18003,'IRS EIN','990018003');
INSERT INTO core.source_record(dataset,id,publisher,source_key,version,original_url,retrieved_at,published_on,filed_on,terms_key,record_cleared,source_kind,original,extraction,transformation)
SELECT 'synthetic',pg_temp.party_id(18203),'Fictional registration and calendar office','Synthetic participant filing',1,'https://example.invalid/participant-filing',
 '2025-05-10T12:00:00Z','2025-05-10','2025-05-10','synthetic',true,'primary',
 jsonb_build_object('lines',(SELECT jsonb_agg(to_jsonb(l)-'code'-'key_version' ORDER BY n) FROM party_lines l),
  'identifiers',(SELECT jsonb_agg(to_jsonb(i) ORDER BY n) FROM identifier_lines i)),
 'Authored minimized filing','Exact filed roles and institutional identifiers. Private values were keyed before persistence.'
WHERE EXISTS(SELECT FROM core.entity WHERE dataset='synthetic' AND id=pg_temp.party_id(18001)) ON CONFLICT DO NOTHING;
INSERT INTO core.participant_line
SELECT s.dataset,s.id,l.n,l.committee,'2025-05-10'::date,l.role,l.key_version,l.code,l.organization,l.amount,l.currency
FROM party_lines l JOIN core.source_record s ON s.dataset='synthetic' AND s.id=pg_temp.party_id(18203) ON CONFLICT DO NOTHING;
INSERT INTO core.organization_identifier_line
SELECT s.dataset,s.id,v.n,pg_temp.party_id(v.entity),v.namespace,v.identifier FROM identifier_lines v JOIN core.source_record s ON s.dataset='synthetic' AND s.id=pg_temp.party_id(18203)
ON CONFLICT DO NOTHING;
INSERT INTO core.filing_clock
SELECT dataset,id,'2025-05-10T12:00Z','filing header' FROM core.source_record WHERE id=pg_temp.party_id(18203) ON CONFLICT DO NOTHING;
INSERT INTO core.fact_release
SELECT dataset,id,fact,'2025-05-11T09:00Z' FROM core.source_record
CROSS JOIN (SELECT 'source' fact UNION ALL SELECT 'participant/'||n FROM party_lines UNION ALL SELECT 'identifier/'||n FROM identifier_lines) k
WHERE id=pg_temp.party_id(18203) ON CONFLICT DO NOTHING;
COMMIT;
