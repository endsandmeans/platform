-- Authored fictional identity register. The source fields are the fixture's input.
BEGIN;
SELECT pg_advisory_xact_lock(21873003);
CREATE TEMP TABLE fixture_entities ON COMMIT DROP AS
SELECT lpad(to_hex(n),32,'0')::uuid AS id,kind,name FROM (VALUES
    (1,'organization','Vellquoin Seedworks'),(2,'organization','Orvindle Relay'),
    (3,'organization','Orvindle Relays'),(4,'organization','Kelmivane Forum'),
    (5,'campaign','Trelluvo Loom'),(6,'campaign','Fenvoro Coil'),
    (7,'person','Quelluvo Fenwickle'),(8,'cluster','Orvindle Pattern'),
    (9,'organization','Trevvilo Bureau')
) AS v(n,kind,name);
INSERT INTO core.entity(dataset,id,kind,name,publishable)
SELECT 'synthetic',id,kind,name,true FROM fixture_entities ON CONFLICT DO NOTHING;
INSERT INTO core.source_record(dataset,id,publisher,source_key,version,original_url,retrieved_at,published_on,
    terms_key,record_cleared,source_kind,original,extraction,transformation)
SELECT 'synthetic',lpad(to_hex(111+v.version),32,'0')::uuid,'Fixture register','Fictional entity register',v.version,
    'https://example.invalid/entity-register','2025-01-01T00:00:00Z'::timestamptz + (v.version-1) * interval '1 month',
    '2025-01-01'::date+(v.version-1)*31,'synthetic',true,'primary',
    jsonb_build_object('entities',jsonb_object_agg(f.id::text,jsonb_build_object('name',
      CASE WHEN v.version=1 THEN 'Orvindle Reading Room' ELSE f.name END,'type',f.kind))),
    'Authored fictional register','Exact name and type from the source entry.'
FROM fixture_entities f CROSS JOIN (VALUES(1),(2)) v(version)
WHERE v.version=2 OR f.id='00000000-0000-0000-0000-000000000002'
GROUP BY v.version ORDER BY v.version ON CONFLICT DO NOTHING;
INSERT INTO core.entity_source
SELECT 'synthetic',f.id,s.id FROM fixture_entities f JOIN core.source_record s
    ON s.dataset='synthetic' AND s.source_key='Fictional entity register' AND (s.original->'entities') ? f.id::text
ORDER BY s.version,f.id ON CONFLICT DO NOTHING;
COMMIT;
