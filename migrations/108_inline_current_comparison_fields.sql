-- Feed the current assertion and transfer rows into the established peer
-- calculation. Keep the review and final transfer populations materialized.
DO $migration$
DECLARE
    definition text := pg_get_functiondef(
        'api.synthetic_profile_comparison(uuid[],text,date,date,text,text)'::regprocedure
    );
    fields constant text[] := ARRAY['latest_assertions', 'approved', 'latest_transfers'];
    field text;
    clause text;
BEGIN
    FOREACH field IN ARRAY fields LOOP
        clause := field || ' AS MATERIALIZED (';
        IF strpos(definition, clause) = 0 THEN
            RAISE EXCEPTION 'Missing comparison input: %', field;
        END IF;
        definition := replace(definition, clause, field || ' AS NOT MATERIALIZED (');
    END LOOP;
    EXECUTE definition;
END
$migration$;
