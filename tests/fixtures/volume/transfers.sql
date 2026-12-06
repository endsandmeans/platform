CREATE TEMP TABLE volume_lines ON COMMIT DROP AS
SELECT n,md5('volume-claim-'||n)::uuid AS id,(n-1)/10+1 AS filing,(n-1)%10 AS line,
    md5('volume-filing-'||((n-1)/10+1))::uuid AS source_id,
    md5('volume-organization-'||CASE WHEN stress AND n IN (500000,1000000) THEN 10001
        WHEN stress THEN 1+(n-1)%9999 ELSE 1+(n-1)%20000 END)::uuid AS payer,
    md5('volume-organization-'||CASE WHEN stress AND n IN (500000,1000000) THEN 20000
        WHEN stress THEN 10001+(n-1)%9999 ELSE 1+(n+(n-1)/20000)%20000 END)::uuid AS payee,
    (1+(n%81919))/100.0 AS amount,'2024-01-01'::date+(n%366) AS booking
FROM import_stage s CROSS JOIN LATERAL generate_series((s.data->>'first')::int,(s.data->>'last')::int) n
CROSS JOIN (SELECT current_setting('endsandmeans.volume_profile',true)='homepage-stress' AS stress) settings
WHERE section='range';
INSERT INTO core.source_record(dataset,id,publisher,source_key,version,original_url,retrieved_at,published_on,
    terms_key,record_cleared,source_kind,original,extraction,transformation)
SELECT 'synthetic',source_id,'Volume fixture register','filing-'||filing,1,'https://example.invalid/filing/'||filing,
    '2025-01-01 UTC','2025-01-01','synthetic',true,'primary',jsonb_build_object('lines',
        jsonb_agg(jsonb_build_object('payer',payer,'payee',payee,'amount',amount,'currency','USD','date',booking) ORDER BY line)),
    'Generated ten-line funding filing','Exact cited fields' FROM volume_lines GROUP BY filing,source_id;
INSERT INTO core.assertion(dataset,id,claim_key,revision,subject,predicate,object,classification,attribution,limitations,
    effective_from,methodology,source_id,locator)
SELECT 'synthetic',id,id,1,payer,'funds',payee,'documented','Volume fixture register','Generated fictional transfer.',
    booking,'1',source_id,'lines['||line||']' FROM volume_lines;
INSERT INTO core.transfer(dataset,assertion_id,namespace,transaction_key,version,amount,currency,category,booked_on)
SELECT 'synthetic',id,'volume-fixture',n::text,1,amount,'USD','fictional transfer',booking FROM volume_lines;
INSERT INTO core.claim_review(dataset,assertion_id,decision,rule_name,rule_version,basis)
SELECT 'synthetic',id,'accept',r.name,r.version,r.basis FROM volume_lines CROSS JOIN core.review_rule r
WHERE r.name='synthetic-fixture' AND r.version=1;
