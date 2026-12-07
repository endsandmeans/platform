-- A possible intermediary has a received and an outgoing raw funding claim.
-- Fold redirects before intersecting the endpoints. The result can contain
-- superseded or private claims. Only the existing funding reader admits pairs.
CREATE FUNCTION core.public_chain_connected_candidates()
RETURNS uuid[]
LANGUAGE sql STABLE
SET search_path=pg_catalog
AS $$
WITH endpoints AS (
    SELECT a.subject,a.object FROM core.assertion a
    WHERE a.dataset='synthetic' AND a.predicate='funds'
    GROUP BY GROUPING SETS ((a.subject),(a.object))
), aliases AS MATERIALIZED (
    SELECT origin,survivor FROM api.entity_redirect WHERE dataset='synthetic'
), senders AS MATERIALIZED (
    SELECT DISTINCT e.subject AS raw_id,coalesce(r.survivor,e.subject) AS canonical_id
    FROM endpoints e LEFT JOIN aliases r ON r.origin=e.subject
    WHERE e.subject IS NOT NULL
), receivers AS (
    SELECT DISTINCT coalesce(r.survivor,e.object) AS canonical_id
    FROM endpoints e LEFT JOIN aliases r ON r.origin=e.object
    WHERE e.object IS NOT NULL
)
SELECT ARRAY(
    SELECT a.id
    FROM senders s JOIN receivers r USING(canonical_id)
    JOIN core.assertion a ON a.dataset='synthetic' AND a.subject=s.raw_id AND a.predicate='funds'
)
$$;
REVOKE ALL ON FUNCTION core.public_chain_connected_candidates() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION core.public_chain_connected_candidates() TO em_funding_lookup;

-- Retain the indexed probe for dense chains. If it finds no qualifying pair,
-- skip claims from senders who cannot form a chain before continuing the scan.
CREATE OR REPLACE FUNCTION api.public_entry_live_chain()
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
    connected_candidates uuid[];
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
        connected_candidates := NULL;
        cursor_day := NULL;
        cursor_id := NULL;
        LOOP
            SELECT array_agg(r.assertion_id ORDER BY r.booked_on DESC,r.assertion_id)
            INTO candidates
            FROM (
                SELECT t.assertion_id,t.booked_on FROM core.transfer t
                WHERE t.dataset='synthetic' AND t.currency=unit AND t.booked_on IS NOT NULL AND t.amount>0
                  AND (connected_candidates IS NULL OR t.assertion_id=ANY(connected_candidates))
                  AND (cursor_day IS NULL OR (t.booked_on<=cursor_day AND
                      (t.booked_on<cursor_day OR t.assertion_id>cursor_id)))
                ORDER BY t.booked_on DESC,t.assertion_id LIMIT 8
            ) r;
            EXIT WHEN candidates IS NULL;
            SELECT p.booked_on INTO latest FROM core.public_chain_candidate_pairs(candidates) p
            ORDER BY array_position(candidates,p.outgoing) LIMIT 1;
            EXIT WHEN latest IS NOT NULL;
            IF connected_candidates IS NULL THEN
                connected_candidates := core.public_chain_connected_candidates();
            END IF;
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
                   AND (connected_candidates IS NULL OR t.assertion_id=ANY(connected_candidates))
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
            IF next_position<2 AND connected_candidates IS NULL THEN
                connected_candidates := core.public_chain_connected_candidates();
            END IF;
            cursor_id := candidates[cardinality(candidates)];
            SELECT t.amount,t.booked_on INTO cursor_amount,cursor_day FROM core.transfer t
              WHERE (t.dataset,t.assertion_id)=('synthetic',cursor_id);
        END LOOP;
    END LOOP;
END $$;
