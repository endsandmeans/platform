CREATE OR REPLACE VIEW api.transfer_diagram_entry WITH (security_barrier=true) AS
SELECT t.dataset,t.assertion_id,t.category,r.source_id,r.locator,
       line.value->>(fields.map->>'label') AS category_label,
       line.value->>(fields.map->>'purpose') AS quoted_purpose,
       CASE WHEN line.value->>(fields.map->>'indicator') IN ('support','oppose')
            THEN line.value->>(fields.map->>'indicator') END AS indicator,
       coalesce(line.value->>(fields.map->>'payer_status')='not_disclosed',false) AS undisclosed_payer,
       coalesce(line.value->>(fields.map->>'expenditure_type')=fields.map->>'independent_expenditure_code',false) AS independent_expenditure,
       line.value->>(fields.map->>'candidate') AS candidate,
       line.value->>(fields.map->>'purpose_code') AS purpose_code
FROM api.transfer t JOIN core.assertion r ON (r.dataset,r.id)=(t.dataset::core.dataset,t.assertion_id)
JOIN core.source_record s ON (s.dataset,s.id)=(r.dataset,r.source_id)
JOIN core.admitted_terms terms ON terms.terms_key=s.terms_key
CROSS JOIN LATERAL (SELECT terms.policy->'diagram_fields' AS map) fields
CROSS JOIN LATERAL (SELECT s.original->(fields.map->>'lines')->t.transaction_key AS value) line
WHERE s.source_kind='primary';

-- The tree and its denominator ledgers read the same current, documented lines.
CREATE FUNCTION api.funding_tree_basis(category text,date_from date,date_to date,place_key text,role_key text)
RETURNS TABLE(id uuid,assertion_id uuid,source_id uuid,source_anchor text,payer uuid,payee uuid,
  amount numeric,currency text,undisclosed boolean,unreconciled boolean)
LANGUAGE sql STABLE AS $$
  SELECT t.assertion_id,t.assertion_id,t.source_id,NULL::text,
    CASE WHEN NOT d.hidden THEN t.payer END,t.payee,t.amount,t.currency,d.hidden,u.id IS NOT NULL
  FROM api.scoped_org_transfers(category,date_from,date_to,place_key,role_key) t
  LEFT JOIN api.transfer_diagram_entry line USING(assertion_id)
  JOIN api.entity e ON e.id=t.payer AND e.dataset='synthetic'
  CROSS JOIN LATERAL (SELECT coalesce(line.undisclosed_payer,false) OR e.kind='undisclosed_source' hidden) d
  LEFT JOIN api.unreconciled_assertion u ON u.id=t.assertion_id
  UNION ALL
  SELECT md5(l.source_id::text||'/participant/'||l.line)::uuid,NULL,l.source_id,'participant-line-'||l.line,
    NULL,l.committee,l.amount,l.currency,false,false
  FROM api.contributor_receipts i CROSS JOIN LATERAL jsonb_to_recordset(i.records)
    l(committee uuid,amount numeric,currency text,source_id uuid,line integer,day date)
  WHERE (category IS NULL OR category='funds') AND place_key IS NULL AND role_key IS NULL
    AND (date_from IS NULL OR l.day>=date_from) AND (date_to IS NULL OR l.day<=date_to)
$$;

CREATE FUNCTION api.funding_tree_level(parents uuid[],category text,date_from date,date_to date,place_key text,role_key text,
    outgoing boolean,row_limit integer,small_share numeric)
RETURNS TABLE(assertion_id uuid,source_id uuid,payer uuid,payee uuid,payee_name text,name_source_id uuid,name_attribute_id uuid,
    amount text,currency text,first_period text,last_period text,out_share text,in_share text,small boolean,undisclosed boolean,
    unreconciled boolean,purpose text,purpose_code text,independent_expenditure boolean,indicator text,candidate text)
LANGUAGE sql STABLE AS $$
WITH basis AS MATERIALIZED (SELECT * FROM api.funding_tree_basis(category,date_from,date_to,place_key,role_key)),
selected AS MATERIALIZED (
  SELECT * FROM basis b WHERE b.assertion_id IS NOT NULL AND
    ((outgoing AND b.payer=ANY(parents)) OR (b.undisclosed AND b.payee=ANY(parents)))
  ORDER BY b.assertion_id LIMIT greatest(0, row_limit)
), receipts AS (
  SELECT b.payee,b.currency,sum(b.amount) total FROM basis b WHERE b.payee IN (SELECT s.payee FROM selected s)
  GROUP BY b.payee,b.currency HAVING bool_and(b.amount IS NOT NULL AND b.amount>=0 AND NOT b.unreconciled) AND sum(b.amount)>0
), spending AS (
  SELECT b.payer,b.currency,sum(b.amount) total FROM basis b WHERE b.payer IN (SELECT s.payer FROM selected s)
  GROUP BY b.payer,b.currency HAVING bool_and(b.amount IS NOT NULL AND b.amount>=0 AND NOT b.unreconciled) AND sum(b.amount)>0
)
SELECT s.assertion_id,s.source_id,s.payer,s.payee,e.name,e.name_source_id,e.name_attribute_id,s.amount::text,s.currency,
  period.first_period,period.last_period,round(100*s.amount/o.total,4)::text,round(100*s.amount/i.total,4)::text,
  coalesce(s.amount<o.total*small_share,false),s.undisclosed,s.unreconciled,d.quoted_purpose,d.purpose_code,
  d.independent_expenditure,d.indicator,d.candidate
FROM selected s JOIN api.entity e ON e.id=s.payee
JOIN api.documented_transfer_scope period USING(assertion_id)
LEFT JOIN api.transfer_diagram_entry d USING(assertion_id)
LEFT JOIN receipts i ON (i.payee,i.currency)=(s.payee,s.currency)
LEFT JOIN spending o ON (o.payer,o.currency)=(s.payer,s.currency)
ORDER BY s.assertion_id
$$;
GRANT EXECUTE ON FUNCTION api.funding_tree_basis(text,date,date,text,text),
  api.funding_tree_level(uuid[],text,date,date,text,text,boolean,integer,numeric) TO em_reader,em_demo_reader;
