CREATE TEMP TABLE volume_lines ON COMMIT DROP AS
SELECT n,md5('volume-claim-'||n)::uuid AS id,(n-1)/10+1 AS filing,(n-1)%10 AS line,
    md5('volume-filing-'||((n-1)/10+1))::uuid AS source_id,
    md5('volume-organization-'||coalesce(example.payer,CASE WHEN profile='ci' AND n BETWEEN 801 AND 840 THEN 42
        WHEN stress AND n IN (500000,1000000) THEN 10001
        WHEN stress THEN 1+(n-1)%9999 ELSE 1+(n-1)%organization_count END))::uuid AS payer,
    md5('volume-organization-'||coalesce(example.payee,CASE WHEN stress AND n IN (500000,1000000) THEN 20000
        WHEN stress THEN 10001+(n-1)%9999 ELSE 1+(n+(n-1)/organization_count)%organization_count END))::uuid AS payee,
    coalesce(example.amount,(1+(n%81919))/100.0) AS amount,
    coalesce(example.booked_on,'2024-01-01'::date+(n%366)) AS booking,
    example.field IS NOT NULL AS filed_example,
    n=999999 AND example.field IS NOT NULL AS coded
FROM import_stage s CROSS JOIN LATERAL generate_series((s.data->>'first')::int,(s.data->>'last')::int) n
CROSS JOIN (SELECT current_setting('endsandmeans.volume_profile',true) AS profile) settings
CROSS JOIN LATERAL (SELECT profile IN ('homepage-stress','homepage-mixed') AS stress,
    CASE WHEN profile='ci' THEN 100 ELSE 20000 END AS organization_count) topology
LEFT JOIN (VALUES (999996,9999,20002,20.00,'2024-09-10'::date),
                  (999997,10000,20001,100.00,'2024-09-01'::date),
                  (999998,20001,20002,100.00,'2024-09-09'::date),
                  (999999,20002,20000,100.00,'2024-09-20'::date)
) example(field,payer,payee,amount,booked_on) ON profile='homepage-mixed' AND n=example.field
WHERE section='range';
INSERT INTO core.source_record(dataset,id,publisher,source_key,version,original_url,retrieved_at,published_on,filed_on,
    terms_key,record_cleared,source_kind,original,extraction,transformation)
SELECT 'synthetic',source_id,'Volume fixture register','filing-'||filing,1,'https://example.invalid/filing/'||filing,
    '2025-01-01 UTC','2025-01-01',CASE WHEN bool_or(filed_example) THEN '2024-10-01'::date END,
    'synthetic',true,'primary',jsonb_build_object('lines',
        jsonb_agg(jsonb_build_object('payer',payer,'payee',payee,'amount',amount,'currency','USD','date',booking) ORDER BY line)) ||
    CASE WHEN bool_or(filed_example) THEN jsonb_build_object('filed_at','2024-10-01T12:00:00Z')
         ELSE '{}'::jsonb END ||
    CASE WHEN bool_or(coded) THEN jsonb_build_object('transfer_lines',jsonb_object_agg(n::text,
        jsonb_build_object('expenditure_type','IE','indicator','support')) FILTER (WHERE coded))
         ELSE '{}'::jsonb END,
    'Generated ten-line funding filing','Exact cited fields' FROM volume_lines GROUP BY filing,source_id;
INSERT INTO core.filing_clock(dataset,source_id,publisher_filed_at,locator)
SELECT DISTINCT 'synthetic'::core.dataset,source_id,'2024-10-01T12:00:00Z'::timestamptz,'filed_at'
FROM volume_lines WHERE filed_example;
INSERT INTO core.assertion(dataset,id,claim_key,revision,subject,predicate,object,classification,attribution,limitations,
    effective_from,methodology,source_id,locator)
SELECT 'synthetic',id,id,1,payer,'funds',payee,'documented','Volume fixture register','Generated fictional transfer.',
    booking,'1',source_id,'lines['||line||']' FROM volume_lines;
INSERT INTO core.transfer(dataset,assertion_id,namespace,transaction_key,version,amount,currency,category,booked_on)
SELECT 'synthetic',id,'volume-fixture',n::text,1,amount,'USD','fictional transfer',booking FROM volume_lines;
INSERT INTO core.claim_review(dataset,assertion_id,decision,rule_name,rule_version,basis)
SELECT 'synthetic',id,'accept',r.name,r.version,r.basis FROM volume_lines CROSS JOIN core.review_rule r
WHERE r.name='synthetic-fixture' AND r.version=1;
