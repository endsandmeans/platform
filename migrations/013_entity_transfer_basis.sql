-- A single entity's boundary is independent of campaign membership. A self
-- transfer is a separate direction and contributes once to the entity ledger.
CREATE FUNCTION api.entity_transfer_basis(entity_id uuid)
RETURNS TABLE(assertion_id uuid, direction text, currency text, amount numeric)
LANGUAGE sql STABLE AS $$
    SELECT t.assertion_id,
           CASE WHEN t.payer=entity_id AND t.payee=entity_id THEN 'self'
                WHEN t.payee=entity_id THEN 'incoming' ELSE 'outgoing' END,
           t.currency,t.amount
    FROM api.transfer t WHERE entity_id IN(t.payer,t.payee)
$$;
GRANT EXECUTE ON FUNCTION api.entity_transfer_basis(uuid) TO em_reader,em_demo_reader;
