-- An anchor's discovery score counts distinct documented, unchallenged records.
CREATE FUNCTION api.anchor_metric_records(category text,since date,until_date date,place_name text,place_role text,metric text)
RETURNS TABLE(anchor_id uuid,assertion_id uuid) LANGUAGE sql STABLE AS $$
 WITH selected AS MATERIALIZED (
   SELECT r.id,r.subject,r.object FROM api.relationship r
   WHERE r.classification='documented' AND NOT r.challenged
     AND (category IS NULL OR r.predicate=category)
     AND (since IS NULL OR coalesce(r.effective_to,r.effective_from)>=since)
     AND (until_date IS NULL OR r.effective_from<=until_date)
     AND (since IS NULL OR until_date IS NULL OR since<=until_date)
     AND ((place_name IS NULL AND place_role IS NULL) OR EXISTS(SELECT FROM api.place p WHERE p.assertion_id=r.id
          AND (place_name IS NULL OR p.place=place_name) AND (place_role IS NULL OR p.role=place_role)))
     AND (metric='documented_links' OR (metric='documented_transfers' AND r.id IN(SELECT assertion_id FROM api.transfer)))
 ) SELECT subject,id FROM selected UNION SELECT object,id FROM selected
$$;
CREATE FUNCTION api.boundary_transfer_basis(members uuid[],category text DEFAULT NULL,since date DEFAULT NULL,
    until_date date DEFAULT NULL,place_name text DEFAULT NULL,place_role text DEFAULT NULL)
RETURNS TABLE(assertion_id uuid,currency text,amount numeric,booked_on date,payer_in boolean,payee_in boolean)
LANGUAGE sql STABLE AS $$
 SELECT t.assertion_id,t.currency,t.amount,t.booked_on,t.payer=ANY(members),t.payee=ANY(members)
 FROM api.transfer t WHERE (t.payer=ANY(members) OR t.payee=ANY(members))
  AND (since IS NULL OR t.booked_on>=since) AND (until_date IS NULL OR t.booked_on<=until_date)
  AND (category IS NULL OR EXISTS(SELECT FROM api.relationship r WHERE r.id=t.assertion_id AND r.predicate=category))
  AND ((place_name IS NULL AND place_role IS NULL) OR EXISTS(SELECT FROM api.place p WHERE p.assertion_id=t.assertion_id
       AND (place_name IS NULL OR p.place=place_name) AND (place_role IS NULL OR p.role=place_role)))
$$;
CREATE FUNCTION api.boundary_totals(members uuid[],category text DEFAULT NULL,since date DEFAULT NULL,
    until_date date DEFAULT NULL,place_name text DEFAULT NULL,place_role text DEFAULT NULL)
RETURNS TABLE(currency text,gross_known numeric,external_known numeric,internal_known numeric,
    outgoing_known numeric,unknown_amounts bigint,transaction_count bigint)
LANGUAGE sql STABLE AS $$
 SELECT b.currency,sum(b.amount),sum(b.amount) FILTER(WHERE NOT b.payer_in AND b.payee_in),
    sum(b.amount) FILTER(WHERE b.payer_in AND b.payee_in),sum(b.amount) FILTER(WHERE b.payer_in AND NOT b.payee_in),
    count(*) FILTER(WHERE b.amount IS NULL),count(*)
 FROM api.boundary_transfer_basis(members,category,since,until_date,place_name,place_role) b GROUP BY b.currency ORDER BY b.currency
$$;
CREATE FUNCTION api.campaign_members(campaign_id uuid) RETURNS uuid[] LANGUAGE sql STABLE AS $$
 SELECT coalesce(array_agg(DISTINCT subject),'{}'::uuid[]) FROM api.relationship WHERE object=campaign_id
 AND predicate='member_of' AND classification='documented' AND NOT challenged
$$;
CREATE OR REPLACE FUNCTION api.campaign_transfer_basis(campaign_id uuid)
RETURNS TABLE(assertion_id uuid,currency text,amount numeric,booked_on date,payer_in boolean,payee_in boolean)
LANGUAGE sql STABLE AS $$ SELECT * FROM api.boundary_transfer_basis(api.campaign_members(campaign_id)) $$;
CREATE OR REPLACE FUNCTION api.campaign_totals(campaign_id uuid,since date DEFAULT NULL,until_date date DEFAULT NULL)
RETURNS TABLE(currency text,gross_known numeric,external_known numeric,internal_known numeric,
    outgoing_known numeric,unknown_amounts bigint,transaction_count bigint)
LANGUAGE sql STABLE AS $$ SELECT * FROM api.boundary_totals(api.campaign_members(campaign_id),NULL,since,until_date) $$;
GRANT EXECUTE ON FUNCTION api.anchor_metric_records(text,date,date,text,text,text),
 api.boundary_transfer_basis(uuid[],text,date,date,text,text),api.boundary_totals(uuid[],text,date,date,text,text),
 api.campaign_members(uuid) TO em_reader,em_demo_reader;
