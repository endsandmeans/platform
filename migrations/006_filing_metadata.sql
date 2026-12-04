-- Publish only these organization-level fields, never a raw record payload.
CREATE VIEW api.filing_field WITH (security_barrier=true) AS
SELECT s.id AS source_id,kv.key AS field,kv.value
FROM api.source s JOIN core.source_record r ON (s.dataset,s.id)=(r.dataset::text,r.id)
CROSS JOIN LATERAL jsonb_each_text(r.original) kv
WHERE kv.key IN ('CMTE_ID','CMTE_NM','CMTE_TP','OBJECT_ID','EIN','TAXPAYER_NAME','RETURN_TYPE','TAX_PERIOD','SUB_DATE');
GRANT SELECT ON api.filing_field TO em_reader,em_demo_reader;
