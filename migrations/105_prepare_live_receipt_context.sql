-- Prepare the same visible identities and resolved classes once per trace.
-- Load each recipient's complete documented receipts before bounding the
-- displayed payers. Seed the next depth from visible committee payers.
CREATE OR REPLACE FUNCTION api.synthetic_committee_receipt_trace(target uuid)
RETURNS TABLE(root uuid,step integer,payee uuid,recipient_name text,payer uuid,payer_name text,
    currency text,share numeric,terminal text,visited uuid[],evidence jsonb)
LANGUAGE plpgsql STABLE SECURITY DEFINER
SET search_path=pg_catalog
SET plan_cache_mode=force_custom_plan
SET join_collapse_limit=1
SET from_collapse_limit=1
SET enable_nestloop=off
SET enable_mergejoin=off
SET work_mem='32MB'
SET jit=off
AS $$
DECLARE
    frontier jsonb;
    traced jsonb := '[]'::jsonb;
    depth integer;
    visible_entities uuid[];
    alias_rows jsonb;
    organization_rows jsonb;
BEGIN
    IF target IS NULL OR NOT pg_has_role(CASE current_setting('role') WHEN 'none' THEN session_user
        ELSE current_setting('role') END,'em_demo_reader','member') THEN
        RETURN;
    END IF;
    WITH entities AS MATERIALIZED (
        SELECT e.id,e.name,e.kind FROM api.entity e WHERE e.dataset='synthetic'
    ), aliases AS MATERIALIZED (
        SELECT r.origin,r.survivor FROM api.entity_redirect r WHERE r.dataset='synthetic'
    ), classes AS MATERIALIZED (
        SELECT coalesce(r.survivor,a.entity_id) AS id,a.value
        FROM core.pattern_registration_attribute a LEFT JOIN aliases r ON r.origin=a.entity_id
        WHERE a.series='organization_class'
    ), organizations AS MATERIALIZED (
        SELECT e.id,e.name,coalesce(a.value,CASE WHEN i.entity_id IS NOT NULL
            THEN 'committee' ELSE 'organization' END) AS org_class
        FROM entities e LEFT JOIN classes a ON a.id=e.id
        LEFT JOIN (SELECT DISTINCT x.entity_id FROM api.entity_identifier x WHERE x.namespace='FEC committee ID') i
            ON i.entity_id=e.id
        WHERE e.kind='organization'
    )
    SELECT ARRAY(SELECT id FROM entities),
        coalesce((SELECT jsonb_agg(to_jsonb(a)) FROM aliases a),'[]'::jsonb),
        coalesce((SELECT jsonb_agg(to_jsonb(o)) FROM organizations o),'[]'::jsonb)
    INTO visible_entities,alias_rows,organization_rows;
    frontier := jsonb_build_array(jsonb_build_object('payer',target,'visited',ARRAY[target],
                                                      'terminal','committee'));
    FOR depth IN 1..3 LOOP
        WITH prior AS MATERIALIZED (
            SELECT p.payer,p.currency,p.visited FROM jsonb_to_recordset(frontier)
                p(payer uuid,currency text,visited uuid[],terminal text)
            WHERE p.terminal='committee'
        ), entities AS MATERIALIZED (
            SELECT unnest(visible_entities) AS id
        ), aliases AS MATERIALIZED (
            SELECT a.origin,a.survivor FROM jsonb_to_recordset(alias_rows) a(origin uuid,survivor uuid)
        ), organizations AS MATERIALIZED (
            SELECT o.id,o.name,o.org_class
            FROM jsonb_to_recordset(organization_rows) o(id uuid,name text,org_class text)
        ), recipients AS MATERIALIZED (
            SELECT o.id,o.name FROM organizations o
            WHERE o.org_class='committee' AND o.id IN (SELECT p.payer FROM prior p)
        ), projected AS MATERIALIZED (
            SELECT t.assertion_id,t.source_id,coalesce(rp.survivor,t.payer) AS payer,
                coalesce(rq.survivor,t.payee) AS payee,t.currency,t.amount
            FROM core.funding_count_receipts(core.funding_claims(NULL,ARRAY(SELECT r.id FROM recipients r))) t
            LEFT JOIN aliases rp ON rp.origin=t.payer LEFT JOIN aliases rq ON rq.origin=t.payee
        ), donors AS (
            SELECT t.payee,t.payer,t.currency,sum(t.amount) AS value,
                bool_and(t.amount IS NOT NULL AND t.amount>=0) AS complete,
                jsonb_agg(jsonb_build_object('assertion_id',t.assertion_id,'source_id',t.source_id)
                          ORDER BY t.assertion_id) AS evidence
            FROM projected t JOIN entities a ON a.id=t.payer
            WHERE t.payee IN (SELECT b.id FROM recipients b)
            GROUP BY t.payee,t.payer,t.currency
        ), ranked AS (
            SELECT d.*,sum(d.value) OVER unit AS total,bool_and(d.complete) OVER unit AS all_known,
                row_number() OVER (PARTITION BY d.payee,d.currency ORDER BY d.payer NULLS LAST) AS payer_order
            FROM donors d WINDOW unit AS (PARTITION BY d.payee,d.currency)
        ), level AS (
            SELECT target AS root,depth AS step,r.payee,b.name AS recipient_name,r.payer,
                a.name AS payer_name,r.currency,
                CASE WHEN r.all_known AND r.total>0 THEN round(r.value*100/r.total,4) END AS share,
                CASE WHEN r.payer=ANY(p.visited) THEN 'cycle'
                     WHEN a.org_class IS NULL THEN 'undisclosed'
                     WHEN a.org_class='organization' THEN 'unclassified'
                     WHEN a.org_class<>'committee' THEN 'source'
                     WHEN depth=3 THEN 'limit' ELSE 'committee' END AS terminal,
                p.visited||r.payer AS visited,r.evidence
            FROM prior p JOIN ranked r ON r.payee=p.payer AND (p.currency IS NULL OR p.currency=r.currency)
            JOIN recipients b ON b.id=r.payee LEFT JOIN organizations a ON a.id=r.payer
            WHERE r.payer_order<=8
        )
        SELECT coalesce(jsonb_agg(to_jsonb(l)),'[]'::jsonb) INTO frontier FROM level l;
        EXIT WHEN jsonb_array_length(frontier)=0;
        traced := traced||frontier;
    END LOOP;
    RETURN QUERY SELECT r.* FROM jsonb_to_recordset(traced)
        r(root uuid,step integer,payee uuid,recipient_name text,payer uuid,payer_name text,
          currency text,share numeric,terminal text,visited uuid[],evidence jsonb)
    ORDER BY r.root,r.currency,r.step,r.visited;
END
$$;
