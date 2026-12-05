-- api.transfer already admits a reviewed, unchallenged relationship and the
-- latest transfer revision. Read that relationship's immutable filing fields
-- by primary key instead of expanding the whole relationship view again.
CREATE VIEW api.documented_transfer_scope WITH (security_barrier=true) AS
SELECT t.assertion_id, t.payer, t.payee, t.amount, t.currency, t.booked_on,
       a.source_id, a.predicate, coalesce(p.first,p.last,t.booking_period) first_period,
       coalesce(p.last,p.first,t.booking_period) last_period
FROM api.transfer t JOIN core.assertion a
  ON (a.dataset,a.id)=(t.dataset::core.dataset,t.assertion_id)
CROSS JOIN LATERAL (SELECT api.period_label(a.effective_from,a.partial_from) AS first,
                           api.period_label(a.effective_to,a.partial_to) AS last) p
WHERE a.classification='documented';
GRANT SELECT ON api.documented_transfer_scope TO em_reader,em_demo_reader;

CREATE OR REPLACE FUNCTION api.scoped_org_transfers(filter_category text, date_from date, date_to date, place_key text, role_key text)
RETURNS TABLE(assertion_id uuid,payer uuid,payee uuid,amount numeric,currency text,booked_on date,source_id uuid)
LANGUAGE sql STABLE AS $$
SELECT t.assertion_id,t.payer,t.payee,t.amount,t.currency,t.booked_on,t.source_id
FROM api.documented_transfer_scope t
WHERE (filter_category IS NULL OR t.predicate=filter_category)
  AND api.matches_period(t.first_period,t.last_period,date_from,date_to)
  AND ((place_key IS NULL AND role_key IS NULL) OR EXISTS (
       SELECT FROM api.place p WHERE p.assertion_id=t.assertion_id
       AND api.matches_place(place_key,p.place_id,p.place) AND (role_key IS NULL OR p.role=role_key)))
$$;

-- Use the same admitted lines for first-spending and first-disclosure dates.
CREATE OR REPLACE FUNCTION api.organization_mechanisms(targets uuid[], category text, date_from date, date_to date,
    place_key text, role_key text, formation_days integer, donor_share numeric, chain_steps integer, days_after integer)
RETURNS TABLE(entity_id uuid, method text, unit text, observed text, evidence jsonb, scope_count bigint)
LANGUAGE sql STABLE AS $$
WITH org AS MATERIALIZED (SELECT * FROM api.organization_class),
scoped AS MATERIALIZED (
  SELECT * FROM api.scoped_org_transfers(category,date_from,date_to,place_key,role_key)
), eligible AS MATERIALIZED (
  SELECT assertion_id,payer,payee,booked_on,currency,source_id FROM api.documented_transfer_scope
), registration AS MATERIALIZED (
  SELECT entity_id,series,CASE WHEN pg_input_is_valid(value,'date') THEN value::date END AS day,source_id,id FROM api.entity_attribute
  WHERE attribute='registration_detail' AND series IN ('formation','scheduled_election') AND is_current AND classification='documented'
    AND value ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
), starts AS (
  SELECT DISTINCT ON (e.payer) e.* FROM eligible e
  WHERE NOT EXISTS(SELECT FROM eligible x WHERE x.payer=e.payer AND x.booked_on IS NULL)
  ORDER BY e.payer,e.booked_on,e.assertion_id
), funding AS (
  SELECT t.payee,t.payer,t.currency,sum(t.amount) amount,bool_and(t.amount IS NOT NULL AND t.amount>=0 AND o.id IS NOT NULL) complete,
    jsonb_agg(jsonb_build_object('assertion_id',t.assertion_id,'source_id',t.source_id) ORDER BY t.assertion_id) cites
  FROM scoped t LEFT JOIN org o ON o.id=t.payer GROUP BY t.payee,t.payer,t.currency
), individual AS MATERIALIZED (
  SELECT records FROM api.contributor_receipts
), persons AS (
  SELECT l.committee payee,l.currency,sum(l.amount) amount,bool_and(l.amount IS NOT NULL AND l.amount>=0) complete,
    jsonb_agg(jsonb_build_object('source_id',l.source_id,'source_anchor','participant-line-'||l.line) ORDER BY l.source_id,l.line) cites
  FROM individual i CROSS JOIN LATERAL jsonb_to_recordset(i.records) l(committee uuid,currency text,amount numeric,source_id uuid,line int,day date)
  WHERE (date_from IS NULL OR l.day>=date_from) AND (date_to IS NULL OR l.day<=date_to)
    AND (category IS NULL OR category='funds') AND place_key IS NULL AND role_key IS NULL
  GROUP BY i.records,l.committee,l.currency
), donors AS (
  SELECT payee,currency,amount,complete,cites FROM funding UNION ALL SELECT * FROM persons
), concentration AS (
  SELECT payee,currency,max(amount) largest,sum(amount) total,jsonb_agg(cites) cites
  FROM donors GROUP BY payee,currency HAVING bool_and(complete) AND sum(amount)>0
), donor_dates AS (
  SELECT t.payee,t.source_id,t.assertion_id,NULL::int line,c.publisher_filed_at stamp
  FROM eligible t JOIN org o ON o.id=t.payer LEFT JOIN api.filing_clock c ON c.source_id=t.source_id
  UNION ALL SELECT p.committee_id,p.source_id,NULL,p.line_no,c.publisher_filed_at FROM api.participant_locator p
  LEFT JOIN api.filing_clock c ON c.source_id=p.source_id WHERE p.role='contributor'
), first_donors AS (
  SELECT DISTINCT ON (d.payee) d.* FROM donor_dates d
  WHERE NOT EXISTS(SELECT FROM donor_dates x WHERE x.payee=d.payee AND x.stamp IS NULL)
  ORDER BY d.payee,d.stamp,d.source_id,d.assertion_id,d.line
), expenditures AS (
  SELECT s.* FROM scoped s JOIN api.transfer_diagram_entry entry ON entry.assertion_id=s.assertion_id
  WHERE entry.indicator IN ('support','oppose')
), chains AS (
  SELECT DISTINCT ON (x.payer,x.currency) x.payer,x.currency,jsonb_build_array(
    jsonb_build_object('source_id',a.source_id,'assertion_id',a.assertion_id),
    jsonb_build_object('source_id',b.source_id,'assertion_id',b.assertion_id),
    jsonb_build_object('source_id',x.source_id,'assertion_id',x.assertion_id)) cites
  FROM expenditures x JOIN scoped b ON b.payee=x.payer AND b.currency=x.currency
    JOIN scoped a ON a.payee=b.payer AND a.currency=x.currency
    JOIN org origin ON origin.id=a.payer JOIN org mid ON mid.id=b.payer JOIN org vendor ON vendor.id=x.payee
  WHERE chain_steps=3 AND x.amount>0 AND b.amount>0 AND a.amount>0 AND a.booked_on<=b.booked_on AND b.booked_on<=x.booked_on
    AND a.payer<>b.payer AND x.payer<>ALL(ARRAY[a.payer,b.payer]) AND x.payee<>ALL(ARRAY[a.payer,b.payer,x.payer])
  ORDER BY x.payer,x.currency,a.assertion_id,b.assertion_id,x.assertion_id
), cases AS (
  SELECT f.entity_id,'recent_formation' method,'days' unit,(s.booked_on-f.day)::text observed,
    jsonb_build_array(jsonb_build_object('source_id',f.source_id,'attribute_id',f.id),
      jsonb_build_object('source_id',s.source_id,'assertion_id',s.assertion_id)) evidence
  FROM registration f JOIN starts s ON s.payer=f.entity_id JOIN scoped t ON t.assertion_id=s.assertion_id
  WHERE f.series='formation' AND s.booked_on-f.day BETWEEN 0 AND formation_days
  UNION ALL SELECT f.entity_id,'post_election_disclosure','days',(((d.stamp AT TIME ZONE 'UTC')::date)-f.day)::text,
    jsonb_build_array(jsonb_build_object('source_id',f.source_id,'attribute_id',f.id),
      jsonb_strip_nulls(jsonb_build_object('source_id',d.source_id,'assertion_id',d.assertion_id,'source_anchor','participant-line-'||d.line)))
  FROM registration f JOIN first_donors d ON d.payee=f.entity_id
  WHERE f.series='scheduled_election' AND (d.stamp AT TIME ZONE 'UTC')::date-f.day>=days_after
    AND ((category IS NULL AND date_from IS NULL AND date_to IS NULL AND place_key IS NULL AND role_key IS NULL)
      OR EXISTS(SELECT FROM scoped s WHERE f.entity_id IN(s.payer,s.payee)))
  UNION ALL SELECT c.payee,'single_source_committee',c.currency,round(100*c.largest/c.total,4)::text,c.cites
  FROM concentration c WHERE 100*c.largest>=donor_share*c.total
  UNION ALL SELECT c.payer,'multi_step_chain',c.currency,chain_steps::text,c.cites FROM chains c
), qualified AS (
  SELECT c.* FROM cases c JOIN org o ON o.id=c.entity_id WHERE o.org_class='committee' OR c.method='multi_step_chain'
), populations AS (
  SELECT method,count(DISTINCT entity_id) n FROM qualified GROUP BY method
)
SELECT q.*,p.n FROM qualified q JOIN populations p USING(method) WHERE targets IS NULL OR q.entity_id=ANY(targets)
ORDER BY q.entity_id,q.method,q.unit
$$;
