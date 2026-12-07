-- Reuse the published attribute projection and narrow its eligible
-- organizations and source records before producing profile and clock rows.
GRANT SELECT(revision,methodology,recorded_at) ON core.ranked_attributes TO em_funding_lookup;
GRANT SELECT(dataset,id,kind) ON core.entity TO em_funding_lookup;
GRANT SELECT(dataset,entity_id,source_id,locator,attribute,series,revision,recorded_at)
    ON core.entity_attribute TO em_funding_lookup;
GRANT SELECT(dataset,source_id,fact_key,first_published_at) ON core.fact_release TO em_funding_lookup;

DO $install$
DECLARE
    projection text := regexp_replace(pg_get_viewdef('api.entity_attribute'::regclass), ';[[:space:]]*$', '');
    member_scan constant text := $pattern$FROM core\.entity_member[[:space:]]*\)$pattern$;
    source_scan constant text := $pattern$FROM api\.source[[:space:]]*\)$pattern$;
BEGIN
    IF regexp_count(projection,member_scan)<>1 OR regexp_count(projection,source_scan)<>1
        OR strpos(projection,'core.ranked_attributes a')=0 THEN
        RAISE EXCEPTION 'Missing published attribute projection input';
    END IF;
    projection := replace(projection,'core.ranked_attributes a','profile_ranks a');
    projection := regexp_replace(projection,member_scan,$members$
        FROM core.entity_member
        WHERE dataset='synthetic' AND canonical_id=target
          AND pg_has_role(CASE current_setting('role') WHEN 'none' THEN session_user
              ELSE current_setting('role') END,'em_demo_reader','member')
        ), profile_ranks AS MATERIALIZED (
            SELECT a.dataset,a.entity_id,a.attribute,a.series,a.revision,a.value,a.source_id,a.locator,
                a.classification,a.methodology,a.recorded_at,a.position,a.reviewed
            FROM core.ranked_attributes a
            WHERE a.dataset='synthetic' AND a.entity_id=ANY(ARRAY(SELECT id FROM admitted)))
    $members$);
    projection := regexp_replace(projection,source_scan,$sources$
        FROM api.source
        WHERE dataset='synthetic' AND id=ANY(ARRAY(SELECT source_id FROM profile_ranks))
        )
    $sources$);
    EXECUTE format($function$
        CREATE FUNCTION api.synthetic_profile_attribute_inputs(target uuid)
        RETURNS TABLE(attributes jsonb, dated_attributes jsonb)
        LANGUAGE sql STABLE SECURITY DEFINER
        SET search_path=pg_catalog SET jit=off
        AS %L
    $function$,format($query$
        WITH attributes AS MATERIALIZED (
            SELECT a.* FROM (%s) a WHERE a.entity_id=target AND a.dataset='synthetic'
              AND pg_has_role(CASE current_setting('role') WHEN 'none' THEN session_user
                  ELSE current_setting('role') END,'em_demo_reader','member')
        ), display AS (
            SELECT id AS attribute_id,entity_id,attribute,coalesce(institution_name,series) AS series,
                revision,value,statement,source_id,locator,classification,is_current
            FROM attributes
        ), dated AS (
            SELECT a.attribute,a.series,a.revision,a.value,a.source_id,a.locator,a.is_current,
                d.publisher_filed_at,d.filing_period,p.first_published_at
            FROM attributes a
            JOIN LATERAL (
                SELECT d.publisher_filed_at,d.filing_period FROM api.filing_clock d
                WHERE (d.dataset,d.source_id)=(a.dataset,a.source_id)
                OFFSET 0
            ) d ON true
            LEFT JOIN LATERAL (
                SELECT p.first_published_at FROM core.fact_release p
                WHERE (p.dataset,p.source_id,p.fact_key)=(a.dataset::core.dataset,a.source_id,'attribute/'||a.id)
                OFFSET 0
            ) p ON true
            WHERE a.classification='documented'
        )
        SELECT CASE WHEN NOT EXISTS (
                   SELECT FROM display GROUP BY attribute,series,is_current,revision HAVING count(*)>1
               ) THEN coalesce((
                   SELECT jsonb_agg(to_jsonb(a) ORDER BY a.entity_id,a.attribute,a.series,a.is_current DESC,a.revision DESC)
                   FROM display a
               ),'[]'::jsonb) END,
               CASE WHEN NOT EXISTS (
                   SELECT FROM dated GROUP BY attribute,series,revision HAVING count(*)>1
                   UNION ALL
                   SELECT FROM dated WHERE attribute='registration_detail' AND split_part(series,'/',1)='report_due'
                   GROUP BY source_id,value HAVING count(DISTINCT series)>1
               ) THEN coalesce((SELECT jsonb_agg(to_jsonb(a)) FROM dated a),'[]'::jsonb) END
    $query$,projection));
END
$install$;
ALTER FUNCTION api.synthetic_profile_attribute_inputs(uuid) OWNER TO em_funding_lookup;
REVOKE ALL ON FUNCTION api.synthetic_profile_attribute_inputs(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION api.synthetic_profile_attribute_inputs(uuid) TO em_reader,em_demo_reader;
