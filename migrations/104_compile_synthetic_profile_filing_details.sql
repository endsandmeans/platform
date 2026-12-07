-- Apply one dated-disclosure calculation to the reader and its verified edition inputs.
DO $install$
DECLARE
    detail_columns constant text := $columns$
TABLE(snapshot text,fact text,unit text,value text,source_id uuid,locator text,filing_time text,site_time timestamptz)
$columns$;
    detail_facts constant text := $facts$
WITH days(snapshot,cutoff) AS (VALUES ('chosen',chosen),('current',CURRENT_DATE)),
attrs AS MATERIALIZED (
    %s
), chosen_attrs AS (
    SELECT DISTINCT ON (d.snapshot,a.attribute,a.series) d.snapshot,d.cutoff,a.*
    FROM days d CROSS JOIN attrs a WHERE (d.snapshot='current' AND a.is_current) OR
      (d.snapshot='chosen' AND api.fact_on_file(d.cutoff,a.publisher_filed_at,a.filing_period,a.first_published_at))
    ORDER BY d.snapshot,a.attribute,a.series,a.revision DESC
), deadlines AS (
    SELECT DISTINCT ON (a.snapshot) a.* FROM chosen_attrs a
    WHERE a.attribute='registration_detail' AND split_part(a.series,'/',1)='report_due'
      AND a.value ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' AND a.value>=a.cutoff::text
    ORDER BY a.snapshot,a.value,a.source_id
), typed AS MATERIALIZED (
    %s
), facts AS (
    SELECT a.snapshot,CASE WHEN a.attribute='registration_detail' THEN split_part(a.series,'/',1) ELSE a.attribute END,'',a.value,a.source_id,a.locator,
       coalesce(to_char(a.publisher_filed_at AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS"Z"'),a.filing_period),a.first_published_at
    FROM chosen_attrs a WHERE a.attribute<>'registration_detail' OR split_part(a.series,'/',1)<>'report_due'
    UNION ALL
    SELECT a.snapshot,'report_due','',a.value,a.source_id,a.locator,
       coalesce(to_char(a.publisher_filed_at AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS"Z"'),a.filing_period),a.first_published_at
    FROM deadlines a
    UNION ALL
    SELECT d.snapshot,e.fact,'',e.value,e.source_id,e.locator,
      coalesce(to_char(e.publisher_filed_at AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS"Z"'),e.filing_period),e.first_published_at
    FROM days d CROSS JOIN typed e WHERE e.is_current
    AND (d.snapshot='current' OR api.fact_on_file(d.cutoff,e.publisher_filed_at,e.filing_period,e.first_published_at))
)
SELECT * FROM facts ORDER BY 1,2,3,6
$facts$;
BEGIN
    EXECUTE format($function$
        CREATE OR REPLACE FUNCTION api.organization_disclosure_details(target uuid, chosen date)
        RETURNS %s LANGUAGE sql STABLE AS %L
    $function$, detail_columns, format(detail_facts,
        'SELECT * FROM api.disclosure_attribute WHERE entity_id=target',
        'SELECT * FROM api.typed_disclosure_clock WHERE entity_id=target'));
    EXECUTE format($function$
        CREATE FUNCTION api.profile_disclosure_detail_facts(chosen date, attribute_history jsonb, typed_history jsonb)
        RETURNS %s LANGUAGE sql STABLE AS %L
    $function$, detail_columns, format(detail_facts, $rows$
        SELECT * FROM jsonb_to_recordset(attribute_history) AS a(attribute text,series text,revision integer,value text,
            source_id uuid,locator text,is_current boolean,publisher_filed_at timestamptz,filing_period text,first_published_at timestamptz)
    $rows$, $rows$
        SELECT * FROM jsonb_to_recordset(typed_history) AS t(fact text,value text,source_id uuid,locator text,
            is_current boolean,publisher_filed_at timestamptz,filing_period text,first_published_at timestamptz)
    $rows$));
END
$install$;
REVOKE ALL ON FUNCTION api.profile_disclosure_detail_facts(date,jsonb,jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION api.profile_disclosure_detail_facts(date,jsonb,jsonb) TO em_reader,em_demo_reader;
