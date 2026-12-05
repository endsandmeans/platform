-- Materialize the resolved boundary once per call. Otherwise the planner can repeat the
-- membership and identity-evidence queries for each amount and each side of a transfer.
CREATE OR REPLACE FUNCTION api.campaign_totals(campaign_id uuid,since date DEFAULT NULL,until_date date DEFAULT NULL)
RETURNS TABLE(currency text,gross_known numeric,external_known numeric,internal_known numeric,
    outgoing_known numeric,unknown_amounts bigint,transaction_count bigint)
LANGUAGE sql STABLE AS $$
    WITH boundary AS MATERIALIZED (SELECT api.campaign_members(campaign_id) AS ids)
    SELECT t.* FROM boundary b CROSS JOIN LATERAL api.boundary_totals(b.ids,NULL,since,until_date) t
$$;
CREATE OR REPLACE FUNCTION api.campaign_transfer_basis(campaign_id uuid)
RETURNS TABLE(assertion_id uuid,currency text,amount numeric,booked_on date,payer_in boolean,payee_in boolean)
LANGUAGE sql STABLE AS $$
    WITH boundary AS MATERIALIZED (SELECT api.campaign_members(campaign_id) AS ids)
    SELECT t.* FROM boundary b CROSS JOIN LATERAL api.boundary_transfer_basis(b.ids) t
$$;
