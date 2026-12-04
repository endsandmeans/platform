-- Only identifiers independently present in a published register entry are visible.
CREATE VIEW api.entity_identifier WITH (security_barrier=true) AS
SELECT DISTINCT ON (x.dataset,x.entity_id,x.namespace,x.identifier)
       link.dataset,x.entity_id,x.namespace,x.identifier,s.id AS source_id
FROM core.external_id x
JOIN api.entity_source link ON (link.dataset,link.entity_id)=(x.dataset::text,x.entity_id)
JOIN api.source s ON (s.dataset,s.id)=(link.dataset,link.source_id)
JOIN api.filing_field f ON f.source_id=s.id AND f.value=x.identifier
WHERE (x.namespace='FEC committee ID' AND s.publisher='Federal Election Commission'
       AND f.field='CMTE_ID' AND x.identifier ~ '^C[0-9]{8}$')
   OR (x.namespace='IRS EIN' AND s.publisher='Internal Revenue Service'
       AND f.field='EIN' AND x.identifier ~ '^[0-9]{9}$')
ORDER BY x.dataset,x.entity_id,x.namespace,x.identifier,s.retrieved_at DESC,s.version DESC,s.id;
GRANT SELECT ON api.entity_identifier TO em_reader,em_demo_reader;
