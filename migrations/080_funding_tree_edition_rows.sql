-- The edition compiler and interactive reader use the same published rows,
-- exact denominators, filing fields and rounding. The HTTP reader stays paged.
CREATE FUNCTION api.funding_tree_rows(parents uuid[],category text,date_from date,date_to date,place_key text,role_key text,
    outgoing boolean,row_limit integer,small_share numeric,after_id uuid, whole_edition boolean)
RETURNS TABLE(assertion_id uuid,source_id uuid,payer uuid,payee uuid,payee_name text,name_source_id uuid,name_attribute_id uuid,
    amount text,currency text,first_period text,last_period text,out_share text,in_share text,small boolean,undisclosed boolean,
    unreconciled boolean,purpose text,purpose_code text,independent_expenditure boolean,indicator text,candidate text)
LANGUAGE sql STABLE AS $$
WITH basis AS MATERIALIZED (SELECT * FROM api.funding_tree_basis(category,date_from,date_to,place_key,role_key)),
selected AS MATERIALIZED (
  SELECT * FROM basis b WHERE b.assertion_id IS NOT NULL AND (after_id IS NULL OR b.assertion_id>after_id) AND
    (whole_edition OR (outgoing AND b.payer=ANY(parents)) OR (b.undisclosed AND b.payee=ANY(parents)))
  ORDER BY b.assertion_id LIMIT CASE WHEN whole_edition THEN NULL ELSE greatest(0,least(row_limit,(SELECT (m.definition#>>'{parameters,maximumLines}')::integer+1
    FROM api.metric_definition m WHERE m.metric='funding_tree' AND m.version=1))) END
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

GRANT EXECUTE ON FUNCTION api.funding_tree_rows(uuid[],text,date,date,text,text,boolean,integer,numeric,uuid,boolean) TO em_demo_reader,em_reader;

CREATE OR REPLACE FUNCTION api.funding_tree_level(parents uuid[],category text,date_from date,date_to date,place_key text,role_key text,
    outgoing boolean,row_limit integer,small_share numeric,after_id uuid)
RETURNS TABLE(assertion_id uuid,source_id uuid,payer uuid,payee uuid,payee_name text,name_source_id uuid,name_attribute_id uuid,
    amount text,currency text,first_period text,last_period text,out_share text,in_share text,small boolean,undisclosed boolean,
    unreconciled boolean,purpose text,purpose_code text,independent_expenditure boolean,indicator text,candidate text)
LANGUAGE sql STABLE AS $$
SELECT * FROM api.funding_tree_rows(parents,category,date_from,date_to,place_key,role_key,
    outgoing,row_limit,small_share,after_id,false)
$$;
