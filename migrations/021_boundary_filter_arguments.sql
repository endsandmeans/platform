-- Positional arguments distinguish the relationship category filter from the
-- source-specific category column on api.transfer.
CREATE OR REPLACE FUNCTION api.boundary_transfer_basis(members uuid[],category text DEFAULT NULL,since date DEFAULT NULL,
    until_date date DEFAULT NULL,place_name text DEFAULT NULL,place_role text DEFAULT NULL)
RETURNS TABLE(assertion_id uuid,currency text,amount numeric,booked_on date,payer_in boolean,payee_in boolean)
LANGUAGE sql STABLE AS $$
 SELECT t.assertion_id,t.currency,t.amount,t.booked_on,t.payer=ANY($1),t.payee=ANY($1)
 FROM api.transfer t WHERE (t.payer=ANY($1) OR t.payee=ANY($1))
  AND ($3 IS NULL OR t.booked_on>=$3) AND ($4 IS NULL OR t.booked_on<=$4)
  AND ($2 IS NULL OR EXISTS(SELECT FROM api.relationship r WHERE r.id=t.assertion_id AND r.predicate=$2))
  AND (($5 IS NULL AND $6 IS NULL) OR EXISTS(SELECT FROM api.place p WHERE p.assertion_id=t.assertion_id
       AND ($5 IS NULL OR p.place=$5) AND ($6 IS NULL OR p.role=$6)))
$$;
