-- Resolve the cited source before expanding its facts. In a transfer-only
-- filing, the raw source key proves there are no attribute clocks to read.
CREATE INDEX filed_attribute_source ON core.entity_attribute(dataset,source_id);

CREATE OR REPLACE VIEW api.filing_fact_clock WITH (security_barrier=true) AS
SELECT s.dataset,s.id AS source_id,f.fact_key,f.locator,c.publisher_filed_at,s.filing_period,r.first_published_at
FROM api.source s
LEFT JOIN core.filing_clock c ON (c.dataset,c.source_id)=(s.dataset::core.dataset,s.id)
CROSS JOIN LATERAL (
    SELECT 'source'::text fact_key,s.source_key locator
    UNION ALL SELECT 'assertion/'||a.id,a.locator FROM core.reader_assertion a
      WHERE (a.dataset,a.source_id)=(s.dataset,s.id)
    UNION ALL SELECT 'attribute/'||e.id,e.locator FROM api.entity_attribute e
      WHERE (e.dataset,e.source_id)=(s.dataset,s.id)
        AND EXISTS (SELECT FROM core.entity_attribute candidate
                    WHERE (candidate.dataset,candidate.source_id)=(s.dataset::core.dataset,s.id))
    UNION ALL SELECT e.fact_key,e.locator FROM api.typed_disclosure_entry e
      WHERE (e.dataset,e.source_id)=(s.dataset,s.id)
        AND (EXISTS (SELECT FROM core.claim_review candidate
                     WHERE (candidate.dataset,candidate.source_id)=(s.dataset::core.dataset,s.id)
                       AND candidate.entry_kind IN ('objective','event','beneficiary'))
             OR EXISTS (SELECT FROM core.campaign_declaration candidate
                        WHERE (candidate.dataset,candidate.source_id)=(s.dataset::core.dataset,s.id)))
    OFFSET 0
) f
LEFT JOIN LATERAL (
    SELECT r.first_published_at FROM core.fact_release r
    WHERE (r.dataset,r.source_id,r.fact_key)=(s.dataset::core.dataset,s.id,f.fact_key)
    OFFSET 0
) r ON true;
