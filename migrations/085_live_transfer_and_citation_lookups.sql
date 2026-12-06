-- Extra citations have their own source key. Start from that filing and
-- consult the authoritative relationship only for its linked assertion.
CREATE INDEX citation_filing_read ON core.citation(dataset,source_id,assertion_id);

CREATE VIEW api.filing_evidence WITH (security_barrier=true) AS
SELECT dataset,id assertion_id,source_id,'basis'::text stance,locator FROM core.reader_assertion
UNION ALL
SELECT r.dataset,c.assertion_id,c.source_id,c.stance,c.locator
FROM core.citation c
JOIN LATERAL (
    SELECT dataset FROM core.reader_assertion r
    WHERE r.dataset=c.dataset::text AND r.id=c.assertion_id
    OFFSET 0
) r ON true
JOIN api.source s ON (s.dataset,s.id)=(r.dataset,c.source_id)
WHERE c.dataset=CASE WHEN pg_has_role(current_user,'em_demo_reader','member')
    THEN 'synthetic'::core.dataset ELSE 'public_record'::core.dataset END;

GRANT SELECT ON api.filing_evidence TO em_reader,em_demo_reader;

-- Keep the edition compiler's population scan on the original fact clock.
-- Point readers can select the filing before expanding assertion evidence.
CREATE VIEW api.filing_fact_clock WITH (security_barrier=true) AS
WITH filing_facts AS NOT MATERIALIZED (
    SELECT s.dataset,s.id source_id,'source'::text fact_key,s.source_key locator FROM api.source s
    UNION ALL SELECT a.dataset,a.source_id,'assertion/'||a.id,a.locator FROM core.reader_assertion a
    UNION ALL SELECT e.dataset,e.source_id,'attribute/'||e.id,e.locator FROM api.entity_attribute e
    UNION ALL SELECT dataset,source_id,fact_key,locator FROM api.typed_disclosure_entry
)
SELECT f.dataset,f.source_id,f.fact_key,f.locator,c.publisher_filed_at,c.filing_period,r.first_published_at
FROM filing_facts f JOIN api.filing_clock c ON (c.dataset,c.source_id)=(f.dataset,f.source_id)
LEFT JOIN core.fact_release r ON (r.dataset::text,r.source_id,r.fact_key)=(f.dataset,f.source_id,f.fact_key);
GRANT SELECT ON api.filing_fact_clock TO em_reader,em_demo_reader;
