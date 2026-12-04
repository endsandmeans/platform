-- Explicitly fictional. IDs are stable only within this synthetic dataset.
BEGIN;
SELECT pg_advisory_xact_lock(21873003);
CREATE OR REPLACE FUNCTION pg_temp.fixture_id(n integer) RETURNS uuid LANGUAGE sql IMMUTABLE AS
$$ SELECT lpad(to_hex(n),32,'0')::uuid $$;

INSERT INTO core.entity(dataset,id,kind,name,publishable)
SELECT 'synthetic',pg_temp.fixture_id(n),kind,name,true FROM (VALUES
    (1,'organization','Vellquoin Seedworks'),(2,'organization','Orvindle Relay'),
    (3,'organization','Orvindle Relays'),(4,'organization','Kelmivane Forum'),
    (5,'campaign','Trelluvo Loom'),(6,'campaign','Fenvoro Coil'),
    (7,'person','Quelluvo Fenwickle'),(8,'cluster','Orvindle Pattern'),
    (9,'organization','Trevvilo Bureau')
) AS v(n,kind,name) ON CONFLICT DO NOTHING;

INSERT INTO core.source_record(dataset,id,publisher,source_key,version,original_url,retrieved_at,
    published_on,license,redistributable,source_kind,original,extraction,transformation)
SELECT 'synthetic',pg_temp.fixture_id(n),'Fixture register',key,ver,'https://example.invalid/'||n,
    '2025-05-01T00:00:00Z','2025-04-30','Fictional demonstration',allowed,'primary',
    jsonb_build_object('fictional',true,'entry',n,'version',ver),
    'Authored fixture','Mapped illustrative lines to directed claims'
FROM (VALUES (101,'ledger',1,true),(102,'ledger',2,true),(103,'challenge',1,true),
    (104,'sealed',1,false)) AS v(n,key,ver,allowed) ON CONFLICT DO NOTHING;

INSERT INTO core.assertion(dataset,id,claim_key,revision,subject,predicate,object,classification,
    reviewed,statement,attribution,limitations,effective_from,methodology,source_id,locator)
SELECT 'synthetic',pg_temp.fixture_id(n),pg_temp.fixture_id(key),ver,pg_temp.fixture_id(src),pred,
    pg_temp.fixture_id(dst),class::core.claim_class,true,claim,'Fixture register',
    'Fictional demonstration. Objectives and original funding intent are unknown.',
    '2025-04-01','1',pg_temp.fixture_id(doc),'Line '||n
FROM (VALUES
    (201,201,1,1,'funds',2,'documented','Fictional research grant, original amount.',101),
    (202,201,2,1,'funds',2,'documented','Fictional research grant, amended amount.',102),
    (203,203,1,2,'funds',3,'documented','Fictional onward research grant.',102),
    (204,204,1,3,'funds',2,'documented','Fictional return transfer.',102),
    (205,205,1,1,'funds',4,'documented','Fictional advocacy grant, amount undisclosed.',102),
    (206,206,1,2,'member_of',5,'documented','Relay participates in the fictional research initiative.',102),
    (207,207,1,3,'member_of',5,'documented','Relays participates in the fictional research initiative.',102),
    (208,208,1,4,'member_of',6,'documented','Forum participates in the fictional advocacy initiative.',102),
    (209,209,1,2,'member_of',6,'documented','Relay participates in both fictional initiatives.',102),
    (210,210,1,7,'board_member_of',2,'documented','Fictional board appointment at Relay.',102),
    (211,211,1,7,'board_member_of',4,'documented','Fictional board appointment at Forum.',102),
    (212,212,1,9,'contracts_with',3,'documented','Fictional public research contract.',102),
    (213,213,1,4,'participates_in',6,'reported','Participation in the event was reported and challenged.',102),
    (214,214,1,1,'funds',9,'documented','Restricted fictional transfer.',104)
) AS v(n,key,ver,src,pred,dst,class,claim,doc) ON CONFLICT DO NOTHING;

INSERT INTO core.citation VALUES ('synthetic',pg_temp.fixture_id(213),pg_temp.fixture_id(103),
    'challenges','Paragraph 2') ON CONFLICT DO NOTHING;
INSERT INTO core.transfer(dataset,assertion_id,namespace,transaction_key,version,amount,currency,category,booked_on)
SELECT 'synthetic',pg_temp.fixture_id(n),'fixture',key,ver,amount,ccy,cat,'2025-04-01'
FROM (VALUES
    (201,'G1',1,95.00,'USD','research_grant'),(202,'G1',2,100.00,'USD','research_grant'),
    (203,'G2',1,100.00,'USD','research_grant'),(204,'G3',1,5.25,'USD','transfer'),
    (205,'G4',1,NULL,'USD','advocacy_grant'),(212,'C1',1,19.99,'EUR','government_contract')
) AS v(n,key,ver,amount,ccy,cat) ON CONFLICT DO NOTHING;
INSERT INTO core.geography VALUES
    ('synthetic',pg_temp.fixture_id(202),'Fictional North','funding_origin'),
    ('synthetic',pg_temp.fixture_id(202),'Fictional South','activity'),
    ('synthetic',pg_temp.fixture_id(203),'Fictional North','activity')
ON CONFLICT DO NOTHING;
COMMIT;
