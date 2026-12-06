-- Both the registry and individual filing lines can supply identifiers.
-- Skip the admission and name joins when neither has a candidate for this reader.
CREATE OR REPLACE VIEW api.entity_identifier WITH (security_barrier=true) AS
SELECT admitted.* FROM (
SELECT * FROM (
WITH members AS MATERIALIZED (SELECT dataset,id,canonical_id FROM core.entity_member),
     documents AS MATERIALIZED (SELECT dataset,id,publisher,retrieved_at,version FROM api.source),
     fields AS MATERIALIZED (SELECT source_id,field,value FROM api.filing_field WHERE field IN ('CMTE_ID','EIN'))
SELECT DISTINCT ON (x.dataset,m.canonical_id,x.namespace,x.identifier)
    m.dataset,m.canonical_id AS entity_id,x.namespace,x.identifier,s.id AS source_id
FROM core.external_id x JOIN members m ON (m.dataset,m.id)=(x.dataset::text,x.entity_id)
JOIN core.entity_source link ON (link.dataset,link.entity_id)=(x.dataset,x.entity_id)
JOIN documents s ON (s.dataset,s.id)=(link.dataset::text,link.source_id)
JOIN fields f ON f.source_id=s.id AND f.value=x.identifier
WHERE (x.namespace='FEC committee ID' AND s.publisher='Federal Election Commission'
       AND f.field='CMTE_ID' AND x.identifier ~ '^C[0-9]{8}$')
   OR (x.namespace='IRS EIN' AND s.publisher='Internal Revenue Service'
       AND f.field='EIN' AND x.identifier ~ '^[0-9]{9}$')
ORDER BY x.dataset,m.canonical_id,x.namespace,x.identifier,s.retrieved_at DESC,s.version DESC,s.id
) original_identifiers
UNION ALL
SELECT DISTINCT e.dataset,e.id,l.namespace,l.identifier,l.source_id
FROM core.organization_identifier_line l JOIN core.participant_filing f ON (f.dataset,f.id)=(l.dataset::text,l.source_id)
JOIN api.entity e ON (e.dataset,e.id)=(f.dataset,l.organization_id) AND e.kind='organization'
) admitted
WHERE EXISTS (
    SELECT FROM core.external_id candidate WHERE candidate.dataset=CASE WHEN pg_has_role(current_user,'em_demo_reader','member')
        THEN 'synthetic'::core.dataset ELSE 'public_record'::core.dataset END
      AND candidate.namespace IN ('FEC committee ID','IRS EIN')
    UNION ALL
    SELECT FROM core.organization_identifier_line line WHERE line.dataset=CASE WHEN pg_has_role(current_user,'em_demo_reader','member')
        THEN 'synthetic'::core.dataset ELSE 'public_record'::core.dataset END
);
