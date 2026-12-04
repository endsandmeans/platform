-- Record age is a reader interpretation. It changes neither evidentiary
-- classification nor the source's reported period.
CREATE TABLE core.relationship_age_policy (
    version integer PRIMARY KEY CHECK(version>0),
    older_after_days integer NOT NULL CHECK(older_after_days>0)
);
INSERT INTO core.relationship_age_policy VALUES(1,730);
CREATE TRIGGER preserve_age_policy BEFORE UPDATE OR DELETE ON core.relationship_age_policy
    FOR EACH ROW EXECUTE FUNCTION core.immutable();
CREATE VIEW api.relationship_age_policy WITH (security_barrier=true) AS
    SELECT version,older_after_days FROM core.relationship_age_policy ORDER BY version DESC LIMIT 1;

CREATE FUNCTION api.documentation_day() RETURNS date LANGUAGE sql STABLE PARALLEL SAFE AS $$
    SELECT coalesce(nullif(current_setting('endsandmeans.documentation_day',true),'')::date,
                    (transaction_timestamp() AT TIME ZONE 'UTC')::date)
$$;

CREATE FUNCTION api.documentation_age(candidates jsonb, compared_on date, threshold_days integer, method_version integer)
RETURNS jsonb LANGUAGE sql IMMUTABLE PARALLEL SAFE AS $$
WITH periods AS (
    SELECT DISTINCT r.source_id,r.period,api.period_start(r.period) lo,api.period_end(r.period) hi
    FROM jsonb_to_recordset(candidates) r(source_id uuid,period text)
    WHERE r.period IS NOT NULL AND api.period_precision(r.period)<>'unknown'
), bounds AS (
    SELECT max(lo) AS earliest,max(hi) AS latest FROM periods
)
SELECT jsonb_build_object(
    'sources', coalesce((SELECT jsonb_agg(jsonb_build_object('source_id',p.source_id,'period',p.period,
            'precision',api.period_precision(p.period)) ORDER BY p.lo DESC,p.hi,p.source_id)
        FROM periods p WHERE p.hi >= bounds.earliest),'[]'::jsonb),
    'as_of',compared_on,'threshold_days',threshold_days,'policy_version',method_version,
    'age_min_days', CASE WHEN earliest<=compared_on THEN greatest(0,compared_on-latest) END,
    'age_max_days', CASE WHEN earliest<=compared_on THEN compared_on-earliest END,
    'status',CASE WHEN earliest IS NULL THEN 'unknown' WHEN earliest>compared_on THEN 'future'
        WHEN compared_on-latest>threshold_days THEN 'older'
        WHEN compared_on-earliest>threshold_days THEN 'uncertain' ELSE 'dated' END)
FROM bounds
$$;

CREATE VIEW api.relationship_documentation WITH (security_barrier=true) AS
WITH candidates AS (
    SELECT e.dataset,e.assertion_id,jsonb_agg(jsonb_build_object('source_id',s.id,
        'period',coalesce(s.publication_period,s.filing_period))) AS dates
    FROM api.evidence e JOIN api.source s ON (s.dataset,s.id)=(e.dataset,e.source_id)
    WHERE e.stance IN ('basis','supports') GROUP BY e.dataset,e.assertion_id
)
SELECT c.dataset,c.assertion_id,api.documentation_age(c.dates,api.documentation_day(),p.older_after_days,p.version) documentation
FROM candidates c CROSS JOIN api.relationship_age_policy p;

CREATE VIEW api.source_documentation WITH (security_barrier=true) AS
SELECT s.id AS source_id,api.documentation_age(jsonb_build_array(jsonb_build_object('source_id',s.id,
    'period',coalesce(s.publication_period,s.filing_period))),api.documentation_day(),p.older_after_days,p.version) documentation
FROM api.source s CROSS JOIN api.relationship_age_policy p;
GRANT SELECT ON api.relationship_age_policy,api.relationship_documentation,api.source_documentation TO em_reader,em_demo_reader;
GRANT EXECUTE ON FUNCTION api.documentation_day(),api.documentation_age(jsonb,date,integer,integer) TO em_reader,em_demo_reader;

-- A policy change affects the interpretation of the same records. The reading
-- day is an explicit comparison input, independent of the publication stamp.
ALTER VIEW api.data_version SET SCHEMA core;
ALTER VIEW core.data_version RENAME TO metric_data_version;
REVOKE SELECT ON core.metric_data_version FROM em_reader,em_demo_reader;
CREATE VIEW api.data_version WITH (security_barrier=true) AS
SELECT v.dataset,'em1-'||left(core.document_content_digest(jsonb_build_array(v.data_version,to_jsonb(p))),24) data_version,
    v.methodology_version FROM core.metric_data_version v CROSS JOIN api.relationship_age_policy p;
GRANT SELECT ON api.data_version TO em_reader,em_demo_reader;
