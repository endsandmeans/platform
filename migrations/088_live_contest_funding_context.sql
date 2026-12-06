-- Include receipts of any documented spender at the root. A filed committee
-- can be followed another step. The concentration denominator includes every
-- admitted receipt, including smaller payers outside the display limit.
CREATE FUNCTION api.contest_live_receipt_trace(roots uuid[])
RETURNS TABLE(root uuid,step integer,payee uuid,recipient_name text,payer uuid,payer_name text,currency text,
  share numeric,terminal text,visited uuid[],evidence jsonb)
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path=pg_catalog
SET plan_cache_mode=force_custom_plan
SET join_collapse_limit=1
SET from_collapse_limit=1
SET enable_nestloop=on
SET enable_mergejoin=off
SET work_mem='32MB'
SET jit=off
AS $$
WITH RECURSIVE allowed AS MATERIALIZED (
  SELECT pg_has_role(CASE current_setting('role') WHEN 'none' THEN session_user ELSE current_setting('role') END,
    'em_demo_reader','member') AS demo
), orgs AS MATERIALIZED (SELECT * FROM api.organization_class WHERE (SELECT demo FROM allowed)), targets AS MATERIALIZED (
  SELECT array_agg(id) ids FROM orgs WHERE id=ANY(roots) OR org_class='committee'
), scoped AS MATERIALIZED (
  SELECT p.* FROM targets t CROSS JOIN LATERAL core.funding_postings(core.funding_claims(NULL,t.ids)) p
  WHERE t.ids IS NOT NULL AND p.payee=ANY(t.ids)
),
donors AS MATERIALIZED (
  SELECT t.payee,t.payer,t.currency,sum(t.amount) value,bool_and(t.amount IS NOT NULL AND t.amount>=0) complete,
    jsonb_agg(jsonb_build_object('assertion_id',t.assertion_id,'source_id',t.source_id) ORDER BY t.assertion_id) evidence
  FROM scoped t
  GROUP BY t.payee,t.payer,t.currency
), ranked AS (
  SELECT d.*,sum(value) OVER unit denominator,bool_and(complete) OVER unit all_known,
    row_number() OVER (PARTITION BY payee,currency ORDER BY payer) position FROM donors d
    WINDOW unit AS (PARTITION BY payee,currency)
), links AS (
  SELECT r.*,p.name payer_name,p.org_class,b.name recipient_name,
    CASE WHEN all_known AND denominator>0 THEN round(100*value/denominator,4) END share
  FROM ranked r JOIN orgs b ON b.id=r.payee LEFT JOIN orgs p ON p.id=r.payer WHERE position<=8
), walk AS (
  SELECT l.payee root,1 step,l.payee,l.recipient_name,l.payer,l.payer_name,l.currency,l.share,l.evidence,
    ARRAY[l.payee,l.payer] visited,l.org_class,l.payer=l.payee cycle FROM links l WHERE l.payee=ANY(roots)
  UNION ALL
  SELECT w.root,w.step+1,l.payee,l.recipient_name,l.payer,l.payer_name,l.currency,l.share,l.evidence,
    w.visited||l.payer,l.org_class,l.payer=ANY(w.visited) FROM walk w JOIN links l ON (l.payee,l.currency)=(w.payer,w.currency)
  WHERE NOT w.cycle AND w.step<3 AND w.org_class='committee'
)
SELECT root,step,payee,recipient_name,payer,payer_name,currency,share,
  CASE WHEN cycle THEN 'cycle' WHEN org_class IS NULL THEN 'undisclosed' WHEN org_class='organization' THEN 'unclassified'
       WHEN org_class<>'committee' THEN 'source' WHEN step=3 THEN 'limit' ELSE 'committee' END,visited,evidence
FROM walk ORDER BY root,currency,step,visited
$$;
ALTER FUNCTION api.contest_live_receipt_trace(uuid[]) OWNER TO em_funding_lookup;
REVOKE ALL ON FUNCTION api.contest_live_receipt_trace(uuid[]) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION api.contest_live_receipt_trace(uuid[]) TO em_reader,em_demo_reader;

-- Committee rules can qualify without a coded expenditure. The other
-- organization classes require a filed position or expenditure type.
-- This test only skips impossible cases. A possible match retains the
-- full calculation and its edition-wide population.
CREATE FUNCTION api.contest_mechanisms_possible(spenders uuid[])
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER
SET search_path=pg_catalog
SET plan_cache_mode=force_custom_plan
SET join_collapse_limit=1
SET from_collapse_limit=1
SET enable_nestloop=on
SET enable_mergejoin=off
SET work_mem='32MB'
SET jit=off
AS $$
WITH requested AS MATERIALIZED (
  SELECT o.id,o.org_class FROM api.organization_class o
  WHERE o.id=ANY(spenders)
    AND pg_has_role(CASE current_setting('role') WHEN 'none' THEN session_user ELSE current_setting('role') END,
      'em_demo_reader','member')
), outgoing AS MATERIALIZED (
  SELECT core.funding_claims(array_agg(id),NULL) ids FROM requested
  HAVING count(*)>0 AND NOT bool_or(org_class='committee')
)
SELECT EXISTS (SELECT FROM requested WHERE org_class='committee') OR EXISTS (
  SELECT FROM outgoing o CROSS JOIN LATERAL core.funding_postings(o.ids) p
  WHERE p.payer=ANY(spenders) AND (p.independent_expenditure OR p.indicator IN ('support','oppose'))
)
$$;
ALTER FUNCTION api.contest_mechanisms_possible(uuid[]) OWNER TO em_funding_lookup;
REVOKE ALL ON FUNCTION api.contest_mechanisms_possible(uuid[]) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION api.contest_mechanisms_possible(uuid[]) TO em_reader,em_demo_reader;
