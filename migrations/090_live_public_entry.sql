-- Rank candidate payments by their filed date or exact amount. Admission
-- and the existence of an earlier receipt are checked before using either order.
CREATE INDEX public_chain_candidate_day ON core.transfer(dataset,currency,booked_on DESC,assertion_id)
WHERE booked_on IS NOT NULL AND amount>0;
CREATE INDEX public_chain_candidate_amount ON core.transfer(dataset,currency,amount DESC,booked_on DESC,assertion_id)
WHERE booked_on IS NOT NULL AND amount>0;

CREATE FUNCTION core.public_chain_candidate_pairs(ids uuid[])
RETURNS TABLE(incoming uuid,outgoing uuid,booked_on date)
LANGUAGE sql STABLE AS $$
WITH payments AS MATERIALIZED (
    SELECT p.assertion_id,p.payer,p.payee,p.currency,t.booked_on
    FROM core.funding_postings(ids) p JOIN core.transfer t
      ON (t.dataset,t.assertion_id)=('synthetic',p.assertion_id)
    WHERE p.predicate='funds' AND p.amount>0 AND t.booked_on IS NOT NULL AND p.payer<>p.payee
), recipients AS MATERIALIZED (
    SELECT core.funding_claims(NULL,array_agg(DISTINCT payer)) ids FROM payments HAVING count(*)>0
), receipts AS MATERIALIZED (
    SELECT p.assertion_id,p.payer,p.payee,p.currency,t.booked_on
    FROM recipients x CROSS JOIN LATERAL core.funding_postings(x.ids) p
    JOIN core.transfer t ON (t.dataset,t.assertion_id)=('synthetic',p.assertion_id)
    WHERE p.predicate='funds' AND p.amount>0 AND t.booked_on IS NOT NULL AND p.payer<>p.payee
)
SELECT r.assertion_id,p.assertion_id,p.booked_on
FROM payments p CROSS JOIN LATERAL (
    SELECT r.assertion_id FROM receipts r
    WHERE r.payee=p.payer AND r.currency=p.currency AND r.payer<>p.payee AND r.booked_on<=p.booked_on
    ORDER BY r.booked_on,r.assertion_id LIMIT 1
) r
ORDER BY array_position(ids,p.assertion_id)
$$;
REVOKE ALL ON FUNCTION core.public_chain_candidate_pairs(uuid[]) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION core.public_chain_candidate_pairs(uuid[]) TO em_funding_lookup;

CREATE FUNCTION api.public_entry_live_chain()
RETURNS TABLE(incoming uuid,outgoing uuid,currency text,chain_rank bigint)
LANGUAGE plpgsql STABLE SECURITY DEFINER
SET search_path=pg_catalog
SET plan_cache_mode=force_custom_plan
SET join_collapse_limit=1
SET from_collapse_limit=1
SET enable_nestloop=on
SET enable_mergejoin=off
SET work_mem='32MB'
SET jit=off
AS $$
DECLARE
    unit text;
    latest date;
    candidates uuid[];
    cursor_day date;
    cursor_id uuid;
    cursor_amount numeric;
    matched record;
    next_position bigint;
BEGIN
    IF NOT pg_has_role(CASE current_setting('role') WHEN 'none' THEN session_user ELSE current_setting('role') END,
                       'em_demo_reader','member') THEN
        RETURN;
    END IF;
    FOR unit IN
        SELECT DISTINCT t.currency FROM core.transfer t
        WHERE t.dataset='synthetic' AND t.booked_on IS NOT NULL AND t.amount>0
        ORDER BY t.currency
    LOOP
        latest := NULL;
        cursor_day := NULL;
        cursor_id := NULL;
        LOOP
            SELECT array_agg(r.assertion_id ORDER BY r.booked_on DESC,r.assertion_id)
            INTO candidates
            FROM (
                SELECT t.assertion_id,t.booked_on FROM core.transfer t
                WHERE t.dataset='synthetic' AND t.currency=unit AND t.booked_on IS NOT NULL AND t.amount>0
                  AND (cursor_day IS NULL OR (t.booked_on<=cursor_day AND
                      (t.booked_on<cursor_day OR t.assertion_id>cursor_id)))
                ORDER BY t.booked_on DESC,t.assertion_id LIMIT 8
            ) r;
            EXIT WHEN candidates IS NULL;
            SELECT p.booked_on INTO latest FROM core.public_chain_candidate_pairs(candidates) p
            ORDER BY array_position(candidates,p.outgoing) LIMIT 1;
            EXIT WHEN latest IS NOT NULL;
            cursor_id := candidates[cardinality(candidates)];
            SELECT t.booked_on INTO cursor_day FROM core.transfer t
              WHERE (t.dataset,t.assertion_id)=('synthetic',cursor_id);
        END LOOP;
        CONTINUE WHEN latest IS NULL;

        cursor_day := NULL;
        cursor_id := NULL;
        cursor_amount := NULL;
        next_position := 0;
        WHILE next_position<2 LOOP
            SELECT array_agg(r.assertion_id ORDER BY r.amount DESC,r.booked_on DESC,r.assertion_id)
            INTO candidates
            FROM (
                SELECT t.assertion_id,t.amount,t.booked_on FROM core.transfer t
                WHERE t.dataset='synthetic' AND t.currency=unit AND t.booked_on>latest-365 AND t.amount>0
                   AND (cursor_amount IS NULL OR (t.amount<=cursor_amount AND
                       (t.amount<cursor_amount OR (t.booked_on<=cursor_day AND
                        (t.booked_on<cursor_day OR t.assertion_id>cursor_id)))))
                ORDER BY t.amount DESC,t.booked_on DESC,t.assertion_id LIMIT 8
            ) r;
            EXIT WHEN candidates IS NULL;
            FOR matched IN SELECT p.* FROM core.public_chain_candidate_pairs(candidates) p
                ORDER BY array_position(candidates,p.outgoing) LOOP
                next_position := next_position+1;
                incoming := matched.incoming;
                outgoing := matched.outgoing;
                currency := unit;
                chain_rank := next_position;
                RETURN NEXT;
                EXIT WHEN next_position=2;
            END LOOP;
            cursor_id := candidates[cardinality(candidates)];
            SELECT t.amount,t.booked_on INTO cursor_amount,cursor_day FROM core.transfer t
              WHERE (t.dataset,t.assertion_id)=('synthetic',cursor_id);
        END LOOP;
    END LOOP;
END $$;
ALTER FUNCTION api.public_entry_live_chain() OWNER TO em_funding_lookup;
REVOKE ALL ON FUNCTION api.public_entry_live_chain() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION api.public_entry_live_chain() TO em_reader,em_demo_reader;

CREATE FUNCTION api.public_entry_chain_details(ids uuid[])
RETURNS TABLE(id uuid,assertion_id uuid,subject uuid,object uuid,src text,dst text,
    src_source_id uuid,src_attribute_id uuid,dst_source_id uuid,dst_attribute_id uuid,
    source_id uuid,filter_start_period text,amount text,currency text,classification text,challenged boolean)
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path=pg_catalog
SET plan_cache_mode=force_custom_plan
SET join_collapse_limit=1
SET from_collapse_limit=1
SET enable_nestloop=on
SET enable_mergejoin=off
SET work_mem='32MB'
SET jit=off
AS $$
WITH allowed AS MATERIALIZED (
    SELECT ids AS permitted WHERE pg_has_role(CASE current_setting('role') WHEN 'none' THEN session_user
      ELSE current_setting('role') END,'em_demo_reader','member')
), steps AS MATERIALIZED (
    SELECT p.* FROM allowed a CROSS JOIN LATERAL core.funding_postings(a.permitted) p
)
SELECT p.assertion_id,p.assertion_id,p.payer,p.payee,e.name,p.payee_name,e.name_source_id,e.name_attribute_id,
       p.name_source_id,p.name_attribute_id,p.source_id,p.first_period,p.amount::text,p.currency,'documented'::text,false
FROM steps p JOIN api.entity e ON e.id=p.payer
WHERE p.predicate='funds' AND p.amount>0 AND p.payer<>p.payee
$$;
ALTER FUNCTION api.public_entry_chain_details(uuid[]) OWNER TO em_funding_lookup;
REVOKE ALL ON FUNCTION api.public_entry_chain_details(uuid[]) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION api.public_entry_chain_details(uuid[]) TO em_reader,em_demo_reader;

-- Feed compilation and live label eligibility use the same filed codes.
CREATE VIEW core.expenditure_source_candidate AS
SELECT s.id FROM core.source_record s JOIN core.admitted_terms t USING(terms_key)
 WHERE s.dataset='synthetic' AND s.source_kind='primary'
 AND EXISTS (
   SELECT FROM jsonb_each(CASE WHEN jsonb_typeof(s.original->(t.policy#>>'{diagram_fields,lines}'))='object'
     THEN s.original->(t.policy#>>'{diagram_fields,lines}') ELSE '{}'::jsonb END) item
   WHERE item.value->>(t.policy#>>'{diagram_fields,indicator}') IN ('support','oppose')
      OR item.value->>(t.policy#>>'{diagram_fields,expenditure_type}')=t.policy#>>'{diagram_fields,independent_expenditure_code}'
 );

CREATE OR REPLACE VIEW api.watch_expenditure_source WITH (security_barrier=true) AS
WITH candidates AS MATERIALIZED (SELECT id FROM core.expenditure_source_candidate)
SELECT s.id AS source_id FROM api.source s WHERE s.dataset='synthetic' AND s.export_allowed
 AND EXISTS(SELECT FROM candidates) AND s.id IN (SELECT id FROM candidates);

GRANT SELECT ON core.expenditure_source_candidate TO em_funding_lookup;

CREATE FUNCTION api.public_mechanisms_possible()
RETURNS boolean
LANGUAGE plpgsql STABLE SECURITY DEFINER
SET search_path=pg_catalog
SET plan_cache_mode=force_custom_plan
SET join_collapse_limit=1
SET from_collapse_limit=1
SET enable_nestloop=on
SET enable_mergejoin=off
SET work_mem='32MB'
SET jit=off
AS $$
DECLARE
    candidates uuid[];
BEGIN
    IF NOT pg_has_role(CASE current_setting('role') WHEN 'none' THEN session_user ELSE current_setting('role') END,
                       'em_demo_reader','member') THEN
        RETURN false;
    END IF;
    IF EXISTS (SELECT FROM api.organization_class WHERE org_class='committee') THEN
        RETURN true;
    END IF;
    SELECT array_agg(id) INTO candidates FROM core.expenditure_source_candidate;
    IF candidates IS NULL THEN
        RETURN false;
    END IF;
    RETURN EXISTS (SELECT FROM api.source WHERE dataset='synthetic' AND id=ANY(candidates));
END $$;
ALTER FUNCTION api.public_mechanisms_possible() OWNER TO em_funding_lookup;
REVOKE ALL ON FUNCTION api.public_mechanisms_possible() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION api.public_mechanisms_possible() TO em_reader,em_demo_reader;
