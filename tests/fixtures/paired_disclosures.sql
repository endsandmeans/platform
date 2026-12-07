-- Two fictional causes file the same structures. Additional committees have
-- vendor registrations only, with no financial relationship to either cause.
BEGIN;
CREATE FUNCTION pg_temp.case_id(key text) RETURNS uuid LANGUAGE sql IMMUTABLE
AS $$ SELECT md5('paired-disclosure/' || key)::uuid $$;

CREATE TEMP TABLE causes ON COMMIT DROP AS SELECT * FROM (VALUES
 ('marsh','A','We support the fictional marsh survey.'),
 ('tram','B','We support the fictional tram timetable project.')
) v(side,series,objective);
CREATE TEMP TABLE actors(key text PRIMARY KEY,name text,class text,formation date,
    objective text,label_id text) ON COMMIT DROP;
INSERT INTO actors
SELECT side||'/'||role,initcap(class)||' '||series||n,class,formation::date,
       CASE WHEN role IN ('subject','child','control') THEN objective END,series||n
FROM causes CROSS JOIN (VALUES
 ('origin',1,'foundation','2002-01-01'),
 ('second',2,'foundation','2003-01-01'),
 ('parent',3,'committee','2025-04-20'),
 ('subject',4,'committee','2025-04-20'),
 ('child',5,'committee','2025-04-22'),
 ('control',6,'committee','2001-01-01')
) v(role,n,class,formation);
INSERT INTO actors VALUES
 ('printing','Vendor 1','organization',NULL,NULL,'V1'),
 ('delivery','Vendor 2','organization',NULL,NULL,'V2');
INSERT INTO actors
SELECT 'unrelated/'||n,'Committee U'||n,'committee',NULL,NULL,'U'||n
FROM generate_series(1,200) n;
INSERT INTO core.entity(dataset,id,name,kind,publishable)
SELECT 'synthetic',pg_temp.case_id(key),name,'organization',true FROM actors;

CREATE TEMP TABLE participants ON COMMIT DROP AS
SELECT a.key, v.line, v.role, v.vendor, v.private_code FROM actors a
CROSS JOIN LATERAL (VALUES
 (1,'expenditure_payee','printing',NULL::bytea),
 (2,'disbursement_payee','delivery',NULL::bytea),
 (3,'treasurer',NULL,CASE WHEN a.key LIKE 'marsh/%' THEN
    decode('6178e2478fac88c617081f671e14c06cd5e342b0a8e1e04105a3d941a3e9d4ad','hex')
    ELSE decode('79ec6f036f07644cb4189b0a57055c469dc3f06657c581dab6b52ae0c1a56326','hex') END)
) v(line,role,vendor,private_code)
WHERE (a.key LIKE 'unrelated/%' AND v.line<=2)
   OR split_part(a.key,'/',2) IN ('subject','child');
CREATE TEMP TABLE registrations ON COMMIT DROP AS
SELECT key,field,value FROM actors CROSS JOIN LATERAL (VALUES
 ('organization_class',class), ('formation',formation::text),
 ('scheduled_election',CASE WHEN split_part(key,'/',2) IN ('subject','child','control') THEN '2025-05-06' END),
 ('report_due',CASE WHEN split_part(key,'/',2) IN ('subject','child','control') THEN '2025-05-12' END),
 ('jurisdiction',CASE WHEN key NOT LIKE 'unrelated/%' THEN 'Fictional Basin' END)
) v(field,value) WHERE value IS NOT NULL;
INSERT INTO core.source_record(dataset,id,publisher,source_key,version,original_url,retrieved_at,
    published_on,filed_on,terms_key,record_cleared,source_kind,original,extraction,transformation)
SELECT 'synthetic',pg_temp.case_id(a.key||'/register'),'Fictional paired register','Registration Filing '||a.label_id,1,
 'https://example.invalid/register/'||a.key,'2025-04-23T12:00Z','2025-04-23','2025-04-23','synthetic',true,'primary',
 jsonb_build_object('name',a.name,'type','organization','registration',
   (SELECT jsonb_object_agg(field,value) FROM registrations r WHERE r.key=a.key),
   'objective_entries',CASE WHEN a.objective IS NULL THEN '[]'::jsonb ELSE jsonb_build_array(
     jsonb_build_object('subject_uuid',pg_temp.case_id(a.key),'statement',a.objective)) END,
   'participants',coalesce((SELECT jsonb_agg(jsonb_strip_nulls(jsonb_build_object('line',line,'role',role,
      'organization',pg_temp.case_id(vendor))) ORDER BY line) FROM participants p WHERE p.key=a.key),'[]'::jsonb)),
 'Authored registration','Exact source fields and numbered participant lines.'
FROM actors a;
INSERT INTO core.entity_source SELECT 'synthetic',pg_temp.case_id(key),pg_temp.case_id(key||'/register') FROM actors;
SELECT core.record_entity_attribute('synthetic',pg_temp.case_id(key),field,'',value,
 pg_temp.case_id(key||'/register'),field,0,'documented','accept')
FROM actors CROSS JOIN LATERAL (VALUES('name',name),('type','organization')) v(field,value);
SELECT core.record_entity_attribute('synthetic',pg_temp.case_id(key),'registration_detail',field,value,
 pg_temp.case_id(key||'/register'),'registration.'||field,202504,'documented','accept')
FROM registrations;
INSERT INTO core.participant_line
SELECT 'synthetic',pg_temp.case_id(key||'/register'),line,pg_temp.case_id(key),'2025-04-23',role,
 CASE WHEN private_code IS NOT NULL THEN 1 END,private_code,pg_temp.case_id(vendor),NULL,NULL
FROM participants;

CREATE TEMP TABLE payments ON COMMIT DROP AS
SELECT side||'/'||ref AS key,
 side||'/'||payer AS payer,
 CASE WHEN payee IN ('printing','delivery') THEN payee ELSE side||'/'||payee END AS payee,
 amount::numeric(12,2),booked::date,filed::date,indicator,
 CASE WHEN ref='main' THEN 'transfer_lines.spend' END AS earlier,ref,series||n AS label_id
FROM causes CROSS JOIN (VALUES
 ('capital',1,'origin','parent',90,'2025-04-24','2025-04-25',NULL),
 ('main',2,'parent','subject',90,'2025-04-26','2025-05-09',NULL),
 ('other',3,'second','subject',10,'2025-04-26','2025-05-09',NULL),
 ('nested',4,'subject','child',20,'2025-04-29','2025-05-10',NULL),
 ('spend',5,'subject','printing',80,'2025-04-30','2025-05-01','support'),
 ('child-spend',6,'child','delivery',20,'2025-05-01','2025-05-02','oppose'),
 ('control-a',7,'origin','control',50,'2025-04-24','2025-04-25',NULL),
 ('control-b',8,'second','control',50,'2025-04-24','2025-04-25',NULL),
 ('control-spend',9,'control','delivery',100,'2025-04-30','2025-05-01',NULL)
) v(ref,n,payer,payee,amount,booked,filed,indicator);
INSERT INTO core.source_record(dataset,id,publisher,source_key,version,original_url,retrieved_at,
 published_on,filed_on,terms_key,record_cleared,source_kind,original,extraction,transformation)
SELECT 'synthetic',pg_temp.case_id(key||'/filing'),'Fictional paired register',
 CASE WHEN indicator IS NULL THEN 'Transfer Filing ' ELSE 'Expenditure Filing ' END||label_id,1,
 'https://example.invalid/filing/'||key,
 filed::timestamp AT TIME ZONE 'UTC',filed,filed,'synthetic',true,'primary',
 jsonb_build_object('transfer_lines',jsonb_build_object(ref,jsonb_strip_nulls(jsonb_build_object(
 'payer',pg_temp.case_id(payer),'payee',pg_temp.case_id(payee),'amount',amount,'currency','USD',
 'date',booked,'expenditure_type',CASE WHEN ref IN ('spend','child-spend') THEN 'IE' END,
 'purpose_code',CASE WHEN ref='capital' THEN 'SYN-GRANT-01' END,
 'indicator',indicator,'candidate',CASE WHEN indicator IS NOT NULL THEN 'Candidate D' END,
 'earlier_report_line',earlier)))),
 'Authored filing','One reviewed payment with its original amount, date and locator.' FROM payments;
WITH claims AS (
 INSERT INTO core.assertion(dataset,id,claim_key,revision,subject,predicate,object,classification,attribution,
 limitations,effective_from,methodology,source_id,locator)
 SELECT 'synthetic',pg_temp.case_id(key),pg_temp.case_id(key),1,pg_temp.case_id(payer),'funds',pg_temp.case_id(payee),
 'documented','Fictional paired register','Timing records the filing sequence only.',booked,'1',
 pg_temp.case_id(key||'/filing'),'transfer_lines.'||ref FROM payments RETURNING dataset,id
) SELECT core.record_review(dataset,id,NULL,'accept','synthetic-fixture',1) FROM claims;
INSERT INTO core.transfer(dataset,assertion_id,namespace,transaction_key,version,amount,currency,category,booked_on)
SELECT 'synthetic',pg_temp.case_id(key),'paired/'||split_part(key,'/',1),ref,1,amount,'USD','filed payment',booked FROM payments;
INSERT INTO core.filing_clock
SELECT dataset,id,filed_on::timestamp AT TIME ZONE 'UTC','filing header' FROM core.source_record
WHERE publisher='Fictional paired register';
INSERT INTO core.fact_release
SELECT c.dataset,c.source_id,'source',c.publisher_filed_at FROM core.filing_clock c
JOIN core.source_record s ON (s.dataset,s.id)=(c.dataset,c.source_id) WHERE s.publisher='Fictional paired register'
UNION ALL SELECT c.dataset,c.source_id,'assertion/'||a.id,c.publisher_filed_at FROM core.filing_clock c
JOIN core.assertion a ON (a.dataset,a.source_id)=(c.dataset,c.source_id)
JOIN payments p ON a.id=pg_temp.case_id(p.key)
UNION ALL SELECT a.dataset,a.source_id,'attribute/'||core.attribute_reference(a.entity_id,a.attribute,a.series,a.source_id,a.locator),
 c.publisher_filed_at FROM core.entity_attribute a JOIN core.filing_clock c ON (c.dataset,c.source_id)=(a.dataset,a.source_id)
JOIN actors ON a.entity_id=pg_temp.case_id(actors.key)
UNION ALL SELECT 'synthetic',pg_temp.case_id(key||'/register'),'participant/'||line,'2025-04-23 UTC'::timestamptz FROM participants
UNION ALL SELECT 'synthetic',pg_temp.case_id(key||'/register'),'objective/0','2025-04-23 UTC'::timestamptz FROM actors WHERE objective IS NOT NULL;
INSERT INTO core.disclosure_reference
SELECT 'synthetic',pg_temp.case_id(side||'/spend'),pg_temp.case_id(side||'/main'),pg_temp.case_id(side||'/main/filing'),
 'transfer_lines.main.earlier_report_line' FROM causes;
INSERT INTO core.source_record(dataset,id,publisher,source_key,version,original_url,retrieved_at,published_on,
 terms_key,record_cleared,source_kind,original,extraction,transformation)
VALUES ('synthetic',pg_temp.case_id('unrelated/1/event'),'Fictional civic register','Event Filing U1',1,
 'https://example.invalid/filing/paired-overview-event','2025-05-02T12:00Z','2025-05-01','synthetic',true,'primary',
 jsonb_build_object('official_events',jsonb_build_array(jsonb_build_object(
   'subject_ids',jsonb_build_array(pg_temp.case_id('unrelated/1')),'event_type','vote','occurred_on','2025-04-30',
   'description','The fictional register recorded a vote on its catalog.'))),
 'Authored event','Dated event with its original subject and locator.');
COMMIT;
