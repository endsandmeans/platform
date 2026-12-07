-- Limit the release lookup to synthetic assertion clocks.
CREATE VIEW core.synthetic_assertion_release WITH (security_barrier=true) AS
SELECT source_id,fact_key,first_published_at FROM core.fact_release
WHERE dataset='synthetic' AND fact_key LIKE 'assertion/%';
REVOKE ALL ON core.synthetic_assertion_release FROM PUBLIC;
GRANT SELECT ON core.synthetic_assertion_release TO em_funding_lookup;

-- Start with raw endpoint candidates so earlier versions are still on file
-- when an amended assertion retains a current approved fact under that key.
CREATE FUNCTION api.synthetic_organization_disclosure_transfers(target uuid, chosen date)
RETURNS TABLE(snapshot text,fact text,unit text,value text,source_id uuid,locator text,filing_time text,site_time timestamptz)
LANGUAGE plpgsql STABLE SECURITY DEFINER
SET search_path=pg_catalog
SET plan_cache_mode=force_custom_plan
SET join_collapse_limit=1
SET from_collapse_limit=1
SET enable_nestloop=off
SET jit=off
AS $$
DECLARE candidate_ids uuid[];
BEGIN
    IF target IS NULL OR NOT pg_has_role(CASE current_setting('role') WHEN 'none' THEN session_user
        ELSE current_setting('role') END,'em_demo_reader','member') THEN
        RETURN;
    END IF;
    candidate_ids := core.funding_claims(ARRAY[target],ARRAY[target]);
    RETURN QUERY WITH days(snapshot,cutoff) AS (VALUES ('chosen',chosen),('current',CURRENT_DATE)),
candidates AS MATERIALIZED (
    SELECT DISTINCT a.claim_key FROM core.assertion a
    WHERE a.dataset='synthetic' AND a.id=ANY(candidate_ids) AND (a.subject=target OR a.object=target)
), latest_ids AS MATERIALIZED (
    SELECT ARRAY(SELECT (
        SELECT a.id FROM core.assertion a WHERE (a.dataset,a.claim_key)=('synthetic',c.claim_key)
        ORDER BY a.revision DESC LIMIT 1
    ) FROM candidates c) AS ids
), approved AS MATERIALIZED (
    SELECT r.id,r.claim_key FROM core.reader_assertion r
    WHERE r.id=ANY((SELECT i.ids FROM latest_ids i)::uuid[]) AND r.classification='documented'
      AND NOT r.challenged AND EXISTS (SELECT FROM api.claim_templates)
), current_lines AS MATERIALIZED (
    SELECT r.claim_key,t.namespace,t.transaction_key FROM core.transfer t
    JOIN approved r ON r.id=t.assertion_id WHERE t.dataset='synthetic'
    AND NOT EXISTS (SELECT FROM core.transfer later
        WHERE (later.dataset,later.namespace,later.transaction_key)=(t.dataset,t.namespace,t.transaction_key)
          AND later.version>t.version)
), historical AS MATERIALIZED (
    SELECT a.id,a.claim_key,a.revision,a.subject,a.object,a.source_id,a.locator,t.amount,t.currency
    FROM current_lines c JOIN core.assertion a ON (a.dataset,a.claim_key)=('synthetic',c.claim_key)
    JOIN core.transfer t ON (t.dataset,t.assertion_id,t.namespace,t.transaction_key)
        =(a.dataset,a.id,c.namespace,c.transaction_key)
    JOIN LATERAL (
        SELECT r.decision FROM core.claim_review r WHERE (r.dataset,r.assertion_id)=(a.dataset,a.id)
        ORDER BY r.id DESC LIMIT 1
    ) review ON review.decision='accept'
    WHERE a.classification='documented' AND (a.subject=target OR a.object=target)
      AND NOT EXISTS (SELECT FROM core.active_suppression s
            WHERE s.kind='assertion' AND (s.dataset,s.family)=(a.dataset,a.claim_key))
), endpoints AS MATERIALIZED (
    SELECT e.id FROM api.entity e WHERE e.dataset='synthetic' AND e.kind IN ('organization','undisclosed_source','person')
), documents AS MATERIALIZED (
    SELECT d.source_id,d.publisher_filed_at,d.filing_period FROM api.filing_clock d WHERE d.dataset='synthetic'
), lines AS MATERIALIZED (
    SELECT a.subject AS payer,a.object AS payee,a.claim_key,a.revision,a.source_id,a.locator,a.amount,a.currency,
        d.publisher_filed_at,d.filing_period,p.first_published_at
    FROM historical a JOIN endpoints payer ON payer.id=a.subject JOIN endpoints payee ON payee.id=a.object
    JOIN documents d ON d.source_id=a.source_id
    LEFT JOIN core.synthetic_assertion_release p ON (p.source_id,p.fact_key)=(a.source_id,'assertion/'||a.id)
    WHERE NOT EXISTS (SELECT FROM core.citation x WHERE (x.dataset,x.assertion_id)=('synthetic',a.id)
        AND (x.stance='challenges' OR NOT EXISTS (SELECT FROM documents ds WHERE ds.source_id=x.source_id)))
),
versions AS (
    SELECT DISTINCT ON (d.snapshot,r.claim_key) d.snapshot,r.*
    FROM days d CROSS JOIN lines r
    WHERE d.snapshot='current' OR api.fact_on_file(d.cutoff,r.publisher_filed_at,r.filing_period,r.first_published_at)
    ORDER BY d.snapshot,r.claim_key,r.revision DESC
), facts AS (
    SELECT r.snapshot,dir.fact,r.currency,r.amount::text,r.source_id,r.locator,
       coalesce(to_char(r.publisher_filed_at AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS"Z"'),r.filing_period),r.first_published_at
    FROM versions r CROSS JOIN LATERAL (VALUES ('spending',r.payer),('receipts',r.payee)) dir(fact,subject)
    WHERE dir.subject=target
)
SELECT * FROM facts ORDER BY 1,2,3,6;
END
$$;
ALTER FUNCTION api.synthetic_organization_disclosure_transfers(uuid,date) OWNER TO em_funding_lookup;
REVOKE ALL ON FUNCTION api.synthetic_organization_disclosure_transfers(uuid,date) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION api.synthetic_organization_disclosure_transfers(uuid,date) TO em_reader,em_demo_reader;

-- Keep dated attributes and typed filings on the same reader in both modes.
CREATE FUNCTION api.organization_disclosure_details(target uuid, chosen date)
RETURNS TABLE(snapshot text,fact text,unit text,value text,source_id uuid,locator text,filing_time text,site_time timestamptz)
LANGUAGE sql STABLE AS $$
WITH days(snapshot,cutoff) AS (VALUES ('chosen',chosen),('current',CURRENT_DATE)),
attrs AS MATERIALIZED (
    SELECT * FROM api.disclosure_attribute WHERE entity_id=target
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
    SELECT * FROM api.typed_disclosure_clock WHERE entity_id=target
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
$$;
REVOKE ALL ON FUNCTION api.organization_disclosure_details(uuid,date) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION api.organization_disclosure_details(uuid,date) TO em_reader,em_demo_reader;

CREATE OR REPLACE FUNCTION api.organization_disclosure(target uuid, chosen date)
RETURNS TABLE(snapshot text,fact text,unit text,value text,source_id uuid,locator text,filing_time text,site_time timestamptz)
LANGUAGE sql STABLE AS $$
WITH days(snapshot,cutoff) AS (VALUES ('chosen',chosen),('current',CURRENT_DATE)),
lines AS MATERIALIZED (SELECT * FROM api.disclosure_transfer WHERE payer=target OR payee=target),
versions AS (
    SELECT DISTINCT ON (d.snapshot,r.claim_key) d.snapshot,r.*
    FROM days d CROSS JOIN lines r
    WHERE d.snapshot='current' OR api.fact_on_file(d.cutoff,r.publisher_filed_at,r.filing_period,r.first_published_at)
    ORDER BY d.snapshot,r.claim_key,r.revision DESC
), facts AS (
    SELECT r.snapshot,dir.fact,r.currency,r.amount::text,r.source_id,r.locator,
       coalesce(to_char(r.publisher_filed_at AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS"Z"'),r.filing_period),r.first_published_at
    FROM versions r CROSS JOIN LATERAL (VALUES ('spending',r.payer),('receipts',r.payee)) dir(fact,subject)
    WHERE dir.subject=target
    UNION ALL
    SELECT * FROM api.organization_disclosure_details(target,chosen)
)
SELECT * FROM facts ORDER BY 1,2,3,6
$$;
