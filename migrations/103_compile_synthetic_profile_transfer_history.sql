-- Read the same reviewed synthetic filing versions used for dated disclosure.
-- Keep only organization endpoints in the edition input.
CREATE VIEW core.synthetic_profile_transfer_history WITH (security_barrier=true) AS
WITH visible_sources AS MATERIALIZED (
    SELECT s.id FROM api.source s WHERE s.dataset='synthetic'
), visible_members AS MATERIALIZED (
    SELECT m.id FROM core.entity_member m WHERE m.dataset='synthetic'
), hidden_sources AS MATERIALIZED (
    SELECT h.id FROM core.hidden_source h WHERE h.dataset='synthetic'
), suppressed AS MATERIALIZED (
    SELECT s.family FROM core.active_suppression s WHERE s.dataset='synthetic' AND s.kind='assertion'
), blocked AS MATERIALIZED (
    SELECT c.assertion_id FROM core.citation c WHERE c.dataset='synthetic' AND (
        c.source_id IN (SELECT id FROM hidden_sources)
        OR c.stance='challenges' AND c.source_id IN (SELECT id FROM visible_sources))
), assertion_revisions AS MATERIALIZED (
    SELECT a.claim_key,max(a.revision) revision FROM core.assertion a
    WHERE a.dataset='synthetic' AND a.revision>1 GROUP BY a.claim_key
), latest_assertions AS MATERIALIZED (
    SELECT a.id,a.subject,a.object,a.source_id,a.claim_key,a.predicate,a.classification
    FROM core.assertion a LEFT JOIN assertion_revisions r ON r.claim_key=a.claim_key
    WHERE a.dataset='synthetic' AND (r.revision IS NULL OR r.revision=a.revision)
), review_candidates AS MATERIALIZED (
    SELECT r.assertion_id,r.id,r.decision FROM core.claim_review r
    WHERE r.dataset='synthetic' AND r.assertion_id IS NOT NULL
), latest_reviews AS MATERIALIZED (
    SELECT DISTINCT ON (r.assertion_id) r.assertion_id,r.decision
    FROM review_candidates r ORDER BY r.assertion_id,r.id DESC
), approved AS MATERIALIZED (
    SELECT a.id,a.claim_key FROM latest_assertions a
    JOIN latest_reviews v ON v.assertion_id=a.id AND v.decision='accept'
    JOIN visible_members p ON p.id=a.subject JOIN visible_members q ON q.id=a.object
    JOIN visible_sources s ON s.id=a.source_id
    WHERE a.classification='documented' AND NOT EXISTS (SELECT FROM suppressed x WHERE x.family=a.claim_key)
      AND NOT EXISTS (SELECT FROM blocked b WHERE b.assertion_id=a.id)
      AND a.predicate NOT IN ('pursues','beneficiary_of','benefits_from','potentially_benefits_from',
                               'has_beneficiary','causes','caused_by','contributes_to_outcome')
      AND EXISTS (SELECT FROM api.claim_templates)
), transfer_versions AS MATERIALIZED (
    SELECT t.namespace,t.transaction_key,max(t.version) version FROM core.transfer t
    WHERE t.dataset='synthetic' AND t.version>1 GROUP BY t.namespace,t.transaction_key
), latest_transfers AS MATERIALIZED (
    SELECT t.assertion_id,t.namespace,t.transaction_key FROM core.transfer t
    LEFT JOIN transfer_versions v ON (v.namespace,v.transaction_key)=(t.namespace,t.transaction_key)
    WHERE t.dataset='synthetic' AND (v.version IS NULL OR v.version=t.version)
), current_lines AS MATERIALIZED (
    SELECT a.claim_key,t.namespace,t.transaction_key FROM latest_transfers t JOIN approved a ON a.id=t.assertion_id
), endpoints AS MATERIALIZED (
    SELECT e.id,e.kind FROM api.entity e WHERE e.dataset='synthetic' AND e.kind IN ('organization','undisclosed_source','person')
), documents AS MATERIALIZED (
    SELECT d.source_id,d.publisher_filed_at,d.filing_period FROM api.filing_clock d WHERE d.dataset='synthetic'
), historically_blocked AS MATERIALIZED (
    SELECT c.assertion_id FROM core.citation c WHERE c.dataset='synthetic' AND
        (c.stance='challenges' OR NOT EXISTS (SELECT FROM documents d WHERE d.source_id=c.source_id))
), lines AS (
    SELECT a.subject AS payer,a.object AS payee,a.id AS assertion_id,a.claim_key,a.revision,a.source_id,a.locator,
        t.amount,t.currency,d.publisher_filed_at,d.filing_period,r.first_published_at
    FROM current_lines l JOIN core.assertion a ON (a.dataset,a.claim_key)=('synthetic',l.claim_key)
    JOIN core.transfer t ON (t.dataset,t.assertion_id,t.namespace,t.transaction_key)=
        (a.dataset,a.id,l.namespace,l.transaction_key)
    JOIN latest_reviews v ON (v.assertion_id,v.decision)=(a.id,'accept')
    JOIN documents d ON d.source_id=a.source_id
    JOIN endpoints p ON p.id=a.subject JOIN endpoints q ON q.id=a.object
    LEFT JOIN core.synthetic_assertion_release r ON (r.source_id,r.fact_key)=(a.source_id,'assertion/'||a.id)
    WHERE a.classification='documented'
      AND NOT EXISTS (SELECT FROM suppressed s WHERE s.family=a.claim_key)
      AND NOT EXISTS (SELECT FROM historically_blocked c WHERE c.assertion_id=a.id)
)
SELECT CASE WHEN p.kind='organization' THEN l.payer END AS payer,
    CASE WHEN q.kind='organization' THEN l.payee END AS payee,l.claim_key,l.revision,l.source_id,l.locator,
    l.amount,l.currency,l.publisher_filed_at,l.filing_period,l.first_published_at
FROM lines l JOIN endpoints p ON p.id=l.payer JOIN endpoints q ON q.id=l.payee
WHERE p.kind='organization' OR q.kind='organization';
REVOKE ALL ON core.synthetic_profile_transfer_history FROM PUBLIC;
GRANT SELECT ON core.synthetic_profile_transfer_history TO em_funding_lookup;

-- The reader supplies filing inputs from the current rights-checked edition.
CREATE FUNCTION api.profile_disclosure_transfer_facts(target uuid, chosen date, history jsonb)
RETURNS TABLE(snapshot text,fact text,unit text,value text,source_id uuid,locator text,filing_time text,site_time timestamptz)
LANGUAGE sql STABLE AS $$
WITH days(snapshot,cutoff) AS (VALUES ('chosen',chosen),('current',CURRENT_DATE)),
lines AS MATERIALIZED (
    SELECT * FROM jsonb_to_recordset(history) r(payer uuid,payee uuid,claim_key uuid,revision integer,source_id uuid,
        locator text,amount numeric,currency text,publisher_filed_at timestamptz,filing_period text,first_published_at timestamptz)
    WHERE r.payer=target OR r.payee=target
), versions AS (
    SELECT DISTINCT ON (d.snapshot,r.claim_key) d.snapshot,r.*
    FROM days d CROSS JOIN lines r
    WHERE d.snapshot='current' OR api.fact_on_file(d.cutoff,r.publisher_filed_at,r.filing_period,r.first_published_at)
    ORDER BY d.snapshot,r.claim_key,r.revision DESC
)
SELECT r.snapshot,dir.fact,r.currency,r.amount::text,r.source_id,r.locator,
    coalesce(to_char(r.publisher_filed_at AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS"Z"'),r.filing_period),r.first_published_at
FROM versions r CROSS JOIN LATERAL (VALUES ('spending',r.payer),('receipts',r.payee)) dir(fact,subject)
WHERE dir.subject=target ORDER BY 1,2,3,6
$$;
REVOKE ALL ON FUNCTION api.profile_disclosure_transfer_facts(uuid,date,jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION api.profile_disclosure_transfer_facts(uuid,date,jsonb) TO em_reader,em_demo_reader;
