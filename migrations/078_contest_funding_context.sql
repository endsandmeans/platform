CREATE VIEW api.contest_total_detail WITH (security_barrier=true) AS
SELECT t.*,e.name spender_name,e.name_source_id,e.name_attribute_id,
  CASE WHEN t.dimension='contest' THEN t.complete AND t.known_amount=(
    SELECT CASE WHEN count(*)=1 THEN min(c.amount) END FROM api.contest_filing c
    WHERE c.contest_id=t.contest_id AND c.currency=t.currency AND c.record_type='contest_control'
  ) END control_matches
FROM api.contest_spending t LEFT JOIN api.entity e ON t.spender=e.id;
GRANT SELECT ON api.contest_total_detail TO em_reader,em_demo_reader;

-- Include receipts of any documented spender at the root. A filed committee
-- can be followed another step. The concentration denominator includes every
-- admitted receipt, including smaller payers outside the display limit.
CREATE FUNCTION api.contest_receipt_trace(roots uuid[])
RETURNS TABLE(root uuid,step integer,payee uuid,recipient_name text,payer uuid,payer_name text,currency text,
  share numeric,terminal text,visited uuid[],evidence jsonb)
LANGUAGE sql STABLE AS $$
WITH RECURSIVE orgs AS MATERIALIZED (SELECT * FROM api.organization_class),
donors AS MATERIALIZED (
  SELECT t.payee,t.payer,t.currency,sum(t.amount) value,bool_and(t.amount IS NOT NULL AND t.amount>=0) complete,
    jsonb_agg(jsonb_build_object('assertion_id',t.assertion_id,'source_id',t.source_id) ORDER BY t.assertion_id) evidence
  FROM api.scoped_org_transfers(NULL,NULL,NULL,NULL,NULL) t
  WHERE t.payee=ANY(roots) OR t.payee IN (SELECT id FROM orgs WHERE org_class='committee')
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
REVOKE ALL ON FUNCTION api.contest_receipt_trace(uuid[]) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION api.contest_receipt_trace(uuid[]) TO em_reader,em_demo_reader;
