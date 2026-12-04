-- Both the displayed sums and their audit trail use the same membership boundary.
CREATE FUNCTION api.campaign_transfer_basis(campaign_id uuid)
RETURNS TABLE(assertion_id uuid, currency text, amount numeric, booked_on date, payer_in boolean, payee_in boolean)
LANGUAGE sql STABLE AS $$
  WITH members AS (
    SELECT subject FROM api.relationship WHERE object=campaign_id AND predicate='member_of' AND NOT challenged
  ), classified AS (
    SELECT t.assertion_id,t.currency,t.amount,t.booked_on,
      EXISTS(SELECT FROM members WHERE subject=t.payer) AS payer_in,
      EXISTS(SELECT FROM members WHERE subject=t.payee) AS payee_in
    FROM api.transfer t
  ) SELECT * FROM classified WHERE payer_in OR payee_in
$$;
GRANT EXECUTE ON FUNCTION api.campaign_transfer_basis(uuid) TO em_reader,em_demo_reader;
CREATE OR REPLACE FUNCTION api.campaign_totals(campaign_id uuid,since date DEFAULT NULL,until_date date DEFAULT NULL)
RETURNS TABLE(currency text,gross_known numeric,external_known numeric,internal_known numeric,
    outgoing_known numeric,unknown_amounts bigint,transaction_count bigint)
LANGUAGE sql STABLE AS $$
 SELECT b.currency,sum(b.amount),sum(b.amount) FILTER(WHERE NOT b.payer_in AND b.payee_in),
   sum(b.amount) FILTER(WHERE b.payer_in AND b.payee_in),sum(b.amount) FILTER(WHERE b.payer_in AND NOT b.payee_in),
   count(*) FILTER(WHERE b.amount IS NULL),count(*)
 FROM api.campaign_transfer_basis(campaign_id) b
 WHERE (since IS NULL OR b.booked_on>=since) AND (until_date IS NULL OR b.booked_on<=until_date)
 GROUP BY b.currency ORDER BY b.currency
$$;
