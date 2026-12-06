-- Load the outgoing candidates and their possible receipts together. The
-- current funding reader can then reuse the source and entity population.
CREATE OR REPLACE FUNCTION core.public_chain_candidate_pairs(ids uuid[])
RETURNS TABLE(incoming uuid,outgoing uuid,booked_on date)
LANGUAGE sql STABLE AS $$
WITH payers AS MATERIALIZED (
    SELECT DISTINCT coalesce(r.survivor,a.subject) AS payer
    FROM core.assertion a LEFT JOIN api.entity_redirect r
      ON r.dataset='synthetic' AND r.origin=a.subject
    WHERE a.dataset='synthetic' AND a.id=ANY(ids)
), candidate_keys AS (
    SELECT ARRAY(SELECT DISTINCT key FROM unnest(
      ids || core.funding_claims(NULL,ARRAY(SELECT payer FROM payers))) k(key)) keys
), receipts AS MATERIALIZED (
    SELECT p.assertion_id,p.payer,p.payee,p.currency,t.booked_on
    FROM candidate_keys k CROSS JOIN LATERAL core.funding_postings(k.keys) p
    JOIN core.transfer t ON (t.dataset,t.assertion_id)=('synthetic',p.assertion_id)
    WHERE p.predicate='funds' AND p.amount>0 AND t.booked_on IS NOT NULL AND p.payer<>p.payee
)
SELECT r.assertion_id,p.assertion_id,p.booked_on
FROM receipts p CROSS JOIN LATERAL (
    SELECT r.assertion_id FROM receipts r
    WHERE r.payee=p.payer AND r.currency=p.currency AND r.payer<>p.payee AND r.booked_on<=p.booked_on
    ORDER BY r.booked_on,r.assertion_id LIMIT 1
) r
WHERE p.assertion_id=ANY(ids)
ORDER BY array_position(ids,p.assertion_id)
$$;
