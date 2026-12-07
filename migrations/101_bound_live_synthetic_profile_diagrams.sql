-- Derive current synthetic widths from admitted transfers when no current
-- compiled edition is available. Preserve the complete currency populations.
GRANT SELECT ON core.entity_member TO em_funding_lookup;
CREATE FUNCTION api.synthetic_profile_diagram_basis(payers uuid[], currencies text[],
    lower_cut double precision, upper_cut double precision)
RETURNS TABLE(payer uuid,currency text,small numeric,medium numeric,gross numeric,complete boolean)
LANGUAGE plpgsql STABLE SECURITY DEFINER
SET search_path=pg_catalog
SET plan_cache_mode=force_custom_plan
SET join_collapse_limit=1
SET from_collapse_limit=1
SET enable_nestloop=off
SET work_mem='128MB'
SET jit=off
AS $$
BEGIN
    IF coalesce(cardinality(payers),0)=0 OR coalesce(cardinality(currencies),0)=0
        OR NOT pg_has_role(CASE current_setting('role') WHEN 'none' THEN session_user
            ELSE current_setting('role') END,'em_demo_reader','member') THEN
        RETURN;
    END IF;
    RETURN QUERY
WITH visible_sources AS MATERIALIZED (
    SELECT s.id FROM api.source s WHERE s.dataset='synthetic'
), visible_members AS MATERIALIZED (
    SELECT m.id,m.canonical_id FROM core.entity_member m WHERE m.dataset='synthetic'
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
    SELECT a.id,a.subject,a.object,a.source_id,a.claim_key,a.predicate
    FROM core.assertion a LEFT JOIN assertion_revisions r ON r.claim_key=a.claim_key
    WHERE a.dataset='synthetic' AND (r.revision IS NULL OR r.revision=a.revision)
), review_candidates AS MATERIALIZED (
    SELECT r.assertion_id,r.id,r.decision FROM core.claim_review r
    WHERE r.dataset='synthetic' AND r.assertion_id IS NOT NULL
), latest_reviews AS MATERIALIZED (
    SELECT DISTINCT ON (r.assertion_id) r.assertion_id,r.decision
    FROM review_candidates r ORDER BY r.assertion_id,r.id DESC
), approved AS MATERIALIZED (
    SELECT a.id,p.canonical_id AS payer FROM latest_assertions a
    JOIN latest_reviews v ON v.assertion_id=a.id AND v.decision='accept'
    JOIN visible_members p ON p.id=a.subject JOIN visible_members q ON q.id=a.object
    JOIN visible_sources s ON s.id=a.source_id
    WHERE NOT EXISTS (SELECT FROM suppressed x WHERE x.family=a.claim_key)
      AND NOT EXISTS (SELECT FROM blocked b WHERE b.assertion_id=a.id)
      AND a.predicate NOT IN ('pursues','beneficiary_of','benefits_from','potentially_benefits_from',
                               'has_beneficiary','causes','caused_by','contributes_to_outcome')
      AND EXISTS (SELECT FROM api.claim_templates)
), transfer_versions AS MATERIALIZED (
    SELECT t.namespace,t.transaction_key,max(t.version) version FROM core.transfer t
    WHERE t.dataset='synthetic' AND t.version>1 GROUP BY t.namespace,t.transaction_key
), latest_transfers AS MATERIALIZED (
    SELECT t.assertion_id,t.currency,t.amount FROM core.transfer t
    LEFT JOIN transfer_versions v ON (v.namespace,v.transaction_key)=(t.namespace,t.transaction_key)
    WHERE t.dataset='synthetic' AND (v.version IS NULL OR v.version=t.version)
), eligible AS MATERIALIZED (
    SELECT a.payer,t.currency,t.amount FROM latest_transfers t JOIN approved a ON a.id=t.assertion_id
    WHERE t.currency=ANY(currencies)
), cutoffs AS (
    SELECT e.currency,percentile_disc(ARRAY[lower_cut,upper_cut]::double precision[])
        WITHIN GROUP (ORDER BY abs(e.amount)) AS cut
    FROM eligible e WHERE e.amount IS NOT NULL GROUP BY e.currency
), totals AS (
    SELECT e.payer,e.currency,sum(abs(e.amount)) AS gross,bool_and(e.amount IS NOT NULL) AS complete
    FROM eligible e WHERE e.payer=ANY(payers) GROUP BY e.payer,e.currency
)
SELECT t.payer,t.currency,c.cut[1],c.cut[2],t.gross,t.complete
FROM totals t LEFT JOIN cutoffs c ON c.currency=t.currency;
END
$$;
ALTER FUNCTION api.synthetic_profile_diagram_basis(uuid[],text[],double precision,double precision) OWNER TO em_funding_lookup;
REVOKE ALL ON FUNCTION api.synthetic_profile_diagram_basis(uuid[],text[],double precision,double precision) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION api.synthetic_profile_diagram_basis(uuid[],text[],double precision,double precision) TO em_reader,em_demo_reader;
