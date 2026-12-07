-- Profile edges and totals share the same admitted relationships. The edge
-- page bounds documentation work after admission and before filing expansion.
CREATE FUNCTION api.synthetic_organization_profile_records(target uuid)
RETURNS TABLE(edges jsonb,totals jsonb,transfer_fields jsonb)
LANGUAGE plpgsql STABLE SECURITY DEFINER
SET search_path=pg_catalog
SET plan_cache_mode=force_custom_plan
SET join_collapse_limit=1
SET from_collapse_limit=1
SET enable_nestloop=off
SET jit=off
AS $$
DECLARE claim_ids uuid[];
BEGIN
    IF target IS NULL OR NOT pg_has_role(CASE current_setting('role') WHEN 'none' THEN session_user
        ELSE current_setting('role') END,'em_demo_reader','member') THEN
        RETURN;
    END IF;
    claim_ids := core.funding_claims(ARRAY[target],ARRAY[target]);
    RETURN QUERY WITH admitted AS MATERIALIZED (
        SELECT r.* FROM core.reader_assertion r
        WHERE r.id=ANY(claim_ids) AND (r.subject=target OR r.object=target)
            AND EXISTS (SELECT FROM api.claim_templates)
    ), selected AS MATERIALIZED (
        SELECT r.* FROM admitted r ORDER BY r.id LIMIT 50
    ), identities AS MATERIALIZED (
        SELECT e.* FROM api.entity e WHERE e.id=ANY(ARRAY(
            SELECT r.subject FROM selected r UNION SELECT r.object FROM selected r
        ))
    ), transfers AS MATERIALIZED (
        SELECT t.* FROM core.current_transfer_fields t
        WHERE t.dataset='synthetic' AND t.assertion_id=ANY(ARRAY(
            SELECT r.id FROM admitted r WHERE NOT r.challenged
        ))
    ), filing_references AS (
        SELECT r.dataset,r.id AS assertion_id,r.source_id FROM selected r
        UNION ALL
        SELECT r.dataset,r.id,c.source_id FROM selected r
        JOIN core.citation c ON (c.dataset,c.assertion_id)=(r.db_dataset,r.id)
        WHERE c.stance='supports'
    ), source_dates AS MATERIALIZED (
        SELECT r.assertion_id,jsonb_agg(jsonb_build_object(
            'source_id',s.id,'period',coalesce(s.publication_period,s.filing_period))) AS dates
        FROM filing_references r JOIN api.source s ON (s.dataset,s.id)=(r.dataset,r.source_id)
        GROUP BY r.assertion_id
    ), edge_page AS (
        SELECT r.id,r.subject,r.object,a.name AS src,b.name AS dst,
            a.name_source_id AS src_source_id,a.name_classification AS src_classification,
            a.name_attribute_id AS src_attribute_id,b.name_source_id AS dst_source_id,
            b.name_classification AS dst_classification,b.name_attribute_id AS dst_attribute_id,
            r.predicate,r.source_id,r.id AS assertion_id,r.classification,r.challenged,
            t.amount::text,t.currency,coalesce(r.effective_start_period,r.effective_end_period,t.booking_period)
                AS filter_start_period,
            api.documentation_age(d.dates,api.documentation_day(),p.older_after_days,p.version) AS documentation
        FROM selected r JOIN identities a ON (a.dataset,a.id)=(r.dataset,r.subject)
        JOIN identities b ON (b.dataset,b.id)=(r.dataset,r.object)
        LEFT JOIN transfers t ON (t.dataset,t.assertion_id)=(r.db_dataset,r.id)
        LEFT JOIN source_dates d ON d.assertion_id=r.id CROSS JOIN api.relationship_age_policy p
    ), directions AS (
        SELECT r.id,r.source_id,t.currency,t.amount,
            CASE WHEN r.subject=target AND r.object=target THEN 'self'
                 WHEN r.object=target THEN 'incoming' ELSE 'outgoing' END AS direction
        FROM admitted r JOIN transfers t ON (t.dataset,t.assertion_id)=(r.db_dataset,r.id)
    ), diagram_fields AS (
        SELECT r.id AS assertion_id,t.category,
            line.value->>(fields.map->>'label') AS category_label,
            line.value->>(fields.map->>'purpose') AS quoted_purpose,
            CASE WHEN line.value->>(fields.map->>'indicator') IN ('support','oppose')
                THEN line.value->>(fields.map->>'indicator') END AS indicator,
            CASE WHEN s.source_kind='primary'
                THEN coalesce(line.value->>(fields.map->>'payer_status')='not_disclosed',false) END AS undisclosed_payer
        FROM selected r JOIN transfers t ON (t.dataset,t.assertion_id)=(r.db_dataset,r.id)
        JOIN LATERAL (
            SELECT f.transaction_key FROM core.transfer f
            WHERE (f.dataset,f.assertion_id)=(t.dataset,t.assertion_id) OFFSET 0
        ) raw ON true
        JOIN LATERAL (
            SELECT f.original,f.source_kind,f.terms_key FROM core.source_record f
            WHERE (f.dataset,f.id)=(r.db_dataset,r.source_id) OFFSET 0
        ) s ON true
        JOIN core.admitted_terms terms USING(terms_key)
        CROSS JOIN LATERAL (SELECT terms.policy->'diagram_fields' AS map) fields
        CROSS JOIN LATERAL (SELECT CASE WHEN s.source_kind='primary'
            THEN s.original->(fields.map->>'lines')->raw.transaction_key END AS value) line
    ), transfer_totals AS (
        SELECT b.direction,b.currency,bool_or(u.id IS NOT NULL) AS unreconciled,
            sum(b.amount)::text AS entity_total,count(*)::text AS entity_count,
            count(*) FILTER(WHERE b.amount IS NULL)::text AS entity_unknown,
            min(b.source_id::text) AS source_id
        FROM directions b LEFT JOIN api.unreconciled_assertion u ON u.id=b.id
        GROUP BY b.direction,b.currency
    )
    SELECT coalesce((SELECT jsonb_agg(to_jsonb(e) ORDER BY e.id) FROM edge_page e),'[]'::jsonb),
           coalesce((SELECT jsonb_agg(to_jsonb(t) ORDER BY t.currency,t.direction) FROM transfer_totals t),'[]'::jsonb),
           coalesce((SELECT jsonb_agg(to_jsonb(d) ORDER BY d.assertion_id) FROM diagram_fields d),'[]'::jsonb);
END
$$;

GRANT SELECT ON core.reader_assertion,core.current_transfer_fields TO em_funding_lookup;
ALTER FUNCTION api.synthetic_organization_profile_records(uuid) OWNER TO em_funding_lookup;
REVOKE ALL ON FUNCTION api.synthetic_organization_profile_records(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION api.synthetic_organization_profile_records(uuid) TO em_reader,em_demo_reader;
