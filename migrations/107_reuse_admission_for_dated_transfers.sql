-- Reuse admission for current receipt candidates and keep every eligible
-- historical version available to the chosen-day calculation. Share the
-- visible entity population with the historical endpoint checks.
CREATE OR REPLACE FUNCTION api.synthetic_organization_disclosure_transfers(target uuid, chosen date)
RETURNS TABLE(snapshot text,fact text,unit text,value text,source_id uuid,locator text,filing_time text,site_time timestamptz)
LANGUAGE plpgsql STABLE SECURITY DEFINER
SET search_path=pg_catalog
SET plan_cache_mode=force_custom_plan
SET join_collapse_limit=1
SET from_collapse_limit=1
SET enable_nestloop=off
SET jit=off
AS $$
DECLARE candidate_ids uuid[];
BEGIN
    IF target IS NULL OR NOT pg_has_role(CASE current_setting('role') WHEN 'none' THEN session_user
        ELSE current_setting('role') END,'em_demo_reader','member') THEN
        RETURN;
    END IF;
    candidate_ids := core.funding_claims(ARRAY[target],ARRAY[target]);
    RETURN QUERY WITH days(snapshot,cutoff) AS (VALUES ('chosen',chosen),('current',CURRENT_DATE)),
candidates AS MATERIALIZED (
    SELECT DISTINCT a.claim_key FROM core.assertion a
    WHERE a.dataset='synthetic' AND a.id=ANY(candidate_ids) AND (a.subject=target OR a.object=target)
), latest_ids AS MATERIALIZED (
    SELECT ARRAY(SELECT (
        SELECT a.id FROM core.assertion a WHERE (a.dataset,a.claim_key)=('synthetic',c.claim_key)
        ORDER BY a.revision DESC LIMIT 1
    ) FROM candidates c) AS ids
), visible_entities AS MATERIALIZED (
    SELECT id,kind FROM api.entity WHERE dataset='synthetic'
), visible_members AS MATERIALIZED (
    SELECT e.id FROM visible_entities e
    UNION ALL SELECT r.origin FROM api.entity_redirect r WHERE r.dataset='synthetic'
), approved AS MATERIALIZED (
    SELECT r.id,a.claim_key
    FROM core.pattern_receipt_claims((SELECT i.ids FROM latest_ids i)::uuid[]) r
    JOIN core.assertion a ON (a.dataset,a.id)=(r.db_dataset,r.id)
    JOIN visible_members payer ON payer.id=r.subject
    JOIN visible_members payee ON payee.id=r.object
    WHERE EXISTS (SELECT FROM api.claim_templates)
), current_lines AS MATERIALIZED (
    SELECT r.claim_key,t.namespace,t.transaction_key FROM core.transfer t
    JOIN approved r ON r.id=t.assertion_id WHERE t.dataset='synthetic'
    AND NOT EXISTS (SELECT FROM core.transfer later
        WHERE (later.dataset,later.namespace,later.transaction_key)=(t.dataset,t.namespace,t.transaction_key)
          AND later.version>t.version)
), historical AS MATERIALIZED (
    SELECT a.id,a.claim_key,a.revision,a.subject,a.object,a.source_id,a.locator,t.amount,t.currency
    FROM current_lines c JOIN core.assertion a ON (a.dataset,a.claim_key)=('synthetic',c.claim_key)
    JOIN core.transfer t ON (t.dataset,t.assertion_id,t.namespace,t.transaction_key)
        =(a.dataset,a.id,c.namespace,c.transaction_key)
    JOIN LATERAL (
        SELECT r.decision FROM core.claim_review r WHERE (r.dataset,r.assertion_id)=(a.dataset,a.id)
        ORDER BY r.id DESC LIMIT 1
    ) review ON review.decision='accept'
    WHERE a.classification='documented' AND (a.subject=target OR a.object=target)
      AND NOT EXISTS (SELECT FROM core.active_suppression s
            WHERE s.kind='assertion' AND (s.dataset,s.family)=(a.dataset,a.claim_key))
), endpoints AS MATERIALIZED (
    SELECT e.id FROM visible_entities e WHERE e.kind IN ('organization','undisclosed_source','person')
), documents AS MATERIALIZED (
    SELECT d.source_id,d.publisher_filed_at,d.filing_period FROM api.filing_clock d WHERE d.dataset='synthetic'
), lines AS MATERIALIZED (
    SELECT a.subject AS payer,a.object AS payee,a.claim_key,a.revision,a.source_id,a.locator,a.amount,a.currency,
        d.publisher_filed_at,d.filing_period,p.first_published_at
    FROM historical a JOIN endpoints payer ON payer.id=a.subject JOIN endpoints payee ON payee.id=a.object
    JOIN documents d ON d.source_id=a.source_id
    LEFT JOIN core.synthetic_assertion_release p ON (p.source_id,p.fact_key)=(a.source_id,'assertion/'||a.id)
    WHERE NOT EXISTS (SELECT FROM core.citation x WHERE (x.dataset,x.assertion_id)=('synthetic',a.id)
        AND (x.stance='challenges' OR NOT EXISTS (SELECT FROM documents ds WHERE ds.source_id=x.source_id)))
),
versions AS (
    SELECT DISTINCT ON (d.snapshot,r.claim_key) d.snapshot,r.*
    FROM days d CROSS JOIN lines r
    WHERE d.snapshot='current' OR api.fact_on_file(d.cutoff,r.publisher_filed_at,r.filing_period,r.first_published_at)
    ORDER BY d.snapshot,r.claim_key,r.revision DESC
), facts AS (
    SELECT r.snapshot,dir.fact,r.currency,r.amount::text,r.source_id,r.locator,
       coalesce(to_char(r.publisher_filed_at AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS"Z"'),r.filing_period),r.first_published_at
    FROM versions r CROSS JOIN LATERAL (VALUES ('spending',r.payer),('receipts',r.payee)) dir(fact,subject)
    WHERE dir.subject=target
)
SELECT * FROM facts ORDER BY 1,2,3,6;
END
$$;
