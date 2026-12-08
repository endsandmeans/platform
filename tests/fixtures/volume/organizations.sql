BEGIN;
CREATE TEMP TABLE organizations ON COMMIT DROP AS
SELECT n,md5('volume-organization-'||n)::uuid id,md5('volume-register-'||n)::uuid source_id,
    'Volume organization '||lpad(n::text,6,'0') AS name,
    (profile IN ('homepage-stress','homepage-mixed') AND n BETWEEN 10001 AND 19999)
      OR n IN (20001,20002) AS committee,
    CASE WHEN n=20001 THEN '2024-08-26' END AS formation,
    CASE WHEN n=20001 THEN '2024-09-28' END AS scheduled_election
FROM (SELECT current_setting('endsandmeans.volume_profile',true) AS profile) settings
CROSS JOIN LATERAL generate_series(1,CASE profile WHEN 'ci' THEN 100 WHEN 'homepage-mixed' THEN 20002 ELSE 20000 END) n;
INSERT INTO core.entity(dataset,id,name,kind,publishable)
SELECT 'synthetic',id,name,'organization',true FROM organizations;
INSERT INTO core.source_record(dataset,id,publisher,source_key,version,original_url,retrieved_at,published_on,
    terms_key,record_cleared,source_kind,original,extraction,transformation)
SELECT 'synthetic',source_id,'Volume fixture register','organization-'||n,1,'https://example.invalid/register/'||n,
    '2025-01-01 UTC','2025-01-01','synthetic',true,'primary',jsonb_build_object('name',name,'type','organization') ||
    CASE WHEN committee THEN jsonb_build_object('registration',jsonb_strip_nulls(jsonb_build_object(
        'organization_class','committee','formation',formation,'scheduled_election',scheduled_election)))
      WHEN n=42 THEN jsonb_build_object('race_entries',jsonb_build_array(jsonb_build_object(
      'id',md5('volume-contest')::uuid,'race','Volume fixture contest','source',md5('volume-filing-5')::uuid)))
      WHEN n=43 THEN jsonb_build_object('record_type','contest_candidate','contest_id',md5('volume-contest')::uuid,
        'candidate_id','SYN-VOLUME','candidate_name','Fictional Volume Candidate','state','VT','district','00','office','House','cycle','2024')
      WHEN n=44 THEN jsonb_build_object('record_type','schedule_e','contest_id',md5('volume-contest')::uuid,
        'candidate_id','SYN-VOLUME','spender',md5('volume-organization-42')::uuid,'support_oppose','S','amount','21.25','currency','USD','line_id','VOL-01')
      ELSE '{}'::jsonb END,
    'Generated organization register','Exact cited fields' FROM organizations;
INSERT INTO core.entity_source SELECT 'synthetic',id,source_id FROM organizations;
WITH inserted AS (
    INSERT INTO core.entity_attribute(dataset,entity_id,attribute,series,revision,value,source_id,locator,classification,methodology)
    SELECT 'synthetic',o.id,v.field,v.series,1,v.value,o.source_id,v.locator,'documented','1'
    FROM organizations o CROSS JOIN LATERAL (VALUES
        ('name','','name',o.name), ('type','','type','organization'),
        ('registration_detail','organization_class','registration.organization_class',
            CASE WHEN o.committee THEN 'committee' END),
        ('registration_detail','formation','registration.formation',o.formation),
        ('registration_detail','scheduled_election','registration.scheduled_election',o.scheduled_election)
    ) v(field,series,locator,value)
    WHERE v.value IS NOT NULL
    RETURNING dataset,id
)
INSERT INTO core.claim_review(dataset,attribute_id,decision,rule_name,rule_version,basis)
SELECT i.dataset,i.id,'accept',r.name,r.version,r.basis FROM inserted i CROSS JOIN core.review_rule r
WHERE r.name='synthetic-fixture' AND r.version=1;
INSERT INTO core.race_filing(dataset,race_id,declaration_source,ordinal)
SELECT 'synthetic',md5('volume-contest')::uuid,source_id,0 FROM organizations WHERE n=42;
COMMIT;
