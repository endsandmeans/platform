-- Two distinct initial payers suffice to find an earlier receipt from a
-- party other than the final payee, without joining every pair of payments.
CREATE VIEW api.public_entry_chain WITH (security_barrier=true) AS
WITH funds AS MATERIALIZED (
  SELECT assertion_id,payer,payee,amount,currency,booked_on
  FROM api.documented_transfer_scope
  WHERE predicate='funds' AND amount>0 AND booked_on IS NOT NULL AND payer<>payee
), first_receipt AS (
  SELECT DISTINCT ON (payee,currency,payer) * FROM funds
  ORDER BY payee,currency,payer,booked_on,assertion_id
), alternatives AS (
  SELECT *,row_number() OVER (PARTITION BY payee,currency ORDER BY booked_on,assertion_id) AS choice
  FROM first_receipt
), pairs AS (
  SELECT DISTINCT ON (t.assertion_id) r.assertion_id AS incoming,t.assertion_id AS outgoing,t.currency,t.amount,t.booked_on
  FROM funds t JOIN alternatives r ON r.payee=t.payer AND r.currency=t.currency
    AND r.payer<>t.payee AND r.booked_on<=t.booked_on AND r.choice<=2
  ORDER BY t.assertion_id,r.choice
), dated AS (
  SELECT *,max(booked_on) OVER (PARTITION BY currency) AS latest FROM pairs
), ranked AS (
  SELECT *,row_number() OVER (PARTITION BY currency ORDER BY amount DESC,booked_on DESC,outgoing) AS position
  FROM dated WHERE booked_on>latest-365
)
SELECT incoming,outgoing,currency,position FROM ranked WHERE position<=2;
GRANT SELECT ON api.public_entry_chain TO em_reader,em_demo_reader;
