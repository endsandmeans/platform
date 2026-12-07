-- Share the admitted transfer population within one live reader snapshot.
-- The comparison uses documented transfers. The diagram uses the full admitted
-- currency population, including reported rows and undisclosed amounts.
CREATE FUNCTION core.synthetic_live_profile_analysis(
    targets uuid[], payers uuid[], currencies text[], lower_cut double precision, upper_cut double precision
) RETURNS TABLE(comparison jsonb,diagram jsonb)
LANGUAGE sql STABLE
SET search_path=pg_catalog
SET join_collapse_limit=1
SET from_collapse_limit=1
SET enable_nestloop=off
SET work_mem='128MB'
SET jit=off
AS $analysis$
WITH RECURSIVE parameters AS MATERIALIZED (
    SELECT targets AS roots, coalesce(cardinality(targets),0) BETWEEN 1 AND 50 AS compare,
      coalesce(cardinality(payers),0)>0 AND coalesce(cardinality(currencies),0)>0 AS draw
), allowed AS MATERIALIZED (
    SELECT pg_has_role(CASE current_setting('role') WHEN 'none' THEN session_user
        ELSE current_setting('role') END,'em_demo_reader','member')
      AND (SELECT compare OR draw FROM parameters) AS yes
),
visible_sources AS MATERIALIZED (
    SELECT s.id FROM api.source s WHERE s.dataset='synthetic' AND (SELECT yes FROM allowed)
), visible_entities AS MATERIALIZED (
    SELECT e.id,e.name,e.name_source_id,e.name_attribute_id,e.kind FROM api.entity e WHERE e.dataset='synthetic' AND (SELECT yes FROM allowed)
), visible_members AS MATERIALIZED (
    SELECT e.id,e.id AS canonical_id FROM visible_entities e
    UNION ALL SELECT r.origin,r.survivor FROM api.entity_redirect r
    WHERE r.dataset='synthetic' AND (SELECT yes FROM allowed)
), hidden_sources AS MATERIALIZED (
    SELECT h.id FROM core.hidden_source h WHERE h.dataset='synthetic'
), suppressed AS MATERIALIZED (
    SELECT s.family FROM core.active_suppression s WHERE s.dataset='synthetic' AND s.kind='assertion'
), blocked AS MATERIALIZED (
    SELECT c.assertion_id FROM core.citation c WHERE c.dataset='synthetic' AND (
        c.source_id IN (SELECT id FROM hidden_sources)
        OR c.stance='challenges' AND c.source_id IN (SELECT id FROM visible_sources))
), assertion_revisions AS MATERIALIZED (
    SELECT a.claim_key,max(a.revision) revision FROM core.assertion a
    WHERE a.dataset='synthetic' AND a.revision>1 GROUP BY a.claim_key
), latest_assertions AS NOT MATERIALIZED (
    SELECT a.id,a.subject,a.object,a.source_id,a.claim_key,a.predicate,a.classification
    FROM core.assertion a LEFT JOIN assertion_revisions r ON r.claim_key=a.claim_key
    WHERE a.dataset='synthetic' AND (r.revision IS NULL OR r.revision=a.revision)
), review_candidates AS MATERIALIZED (
    SELECT r.assertion_id,r.id,r.decision FROM core.claim_review r
    WHERE r.dataset='synthetic' AND r.assertion_id IS NOT NULL
), latest_reviews AS MATERIALIZED (
    SELECT DISTINCT ON (r.assertion_id) r.assertion_id,r.decision
    FROM review_candidates r ORDER BY r.assertion_id,r.id DESC
), approved AS NOT MATERIALIZED (
    SELECT a.id,a.source_id,p.canonical_id AS payer,q.canonical_id AS payee,a.classification FROM latest_assertions a
    JOIN latest_reviews v ON v.assertion_id=a.id AND v.decision='accept'
    JOIN visible_members p ON p.id=a.subject JOIN visible_members q ON q.id=a.object
    JOIN visible_sources s ON s.id=a.source_id
    WHERE NOT EXISTS (SELECT FROM suppressed x WHERE x.family=a.claim_key)
      AND NOT EXISTS (SELECT FROM blocked b WHERE b.assertion_id=a.id)
      AND a.predicate NOT IN ('pursues','beneficiary_of','benefits_from','potentially_benefits_from',
                               'has_beneficiary','causes','caused_by','contributes_to_outcome')
      AND EXISTS (SELECT FROM api.claim_templates)
), transfer_versions AS MATERIALIZED (
    SELECT t.namespace,t.transaction_key,max(t.version) version FROM core.transfer t
    WHERE t.dataset='synthetic' AND t.version>1 GROUP BY t.namespace,t.transaction_key
), latest_transfers AS NOT MATERIALIZED (
    SELECT t.assertion_id,t.currency,t.amount,t.booked_on FROM core.transfer t
    LEFT JOIN transfer_versions v ON (v.namespace,v.transaction_key)=(t.namespace,t.transaction_key)
    WHERE t.dataset='synthetic' AND (v.version IS NULL OR v.version=t.version)
), admitted_transfers AS MATERIALIZED (
    SELECT a.id AS assertion_id,a.payer,a.payee,t.amount,t.currency,t.booked_on,a.source_id,a.classification
    FROM latest_transfers t JOIN approved a ON a.id=t.assertion_id
    WHERE (SELECT compare FROM parameters) OR t.currency=ANY(currencies)
), transfers AS NOT MATERIALIZED (
    SELECT assertion_id,payer,payee,amount,currency,booked_on,source_id
    FROM admitted_transfers WHERE classification='documented'
),
attrs AS MATERIALIZED (
    SELECT e.canonical_id AS entity_id,CASE WHEN split_part(a.series,'/',1) IN ('candidate_supported','candidate_opposed')
      THEN split_part(a.series,'/',1) ELSE a.series END series,a.value,a.source_id,
      core.attribute_reference(a.entity_id,a.attribute,a.series,a.source_id,a.locator) AS id,a.locator
    FROM core.ranked_attributes a JOIN visible_members e ON e.id=a.entity_id
    JOIN visible_sources s ON s.id=a.source_id
    WHERE a.dataset='synthetic' AND a.attribute='registration_detail'
      AND a.classification='documented' AND a.position=1 AND a.reviewed
      AND EXISTS (SELECT FROM api.claim_templates)
)
, committee_ids AS MATERIALIZED (
    SELECT DISTINCT entity_id FROM api.entity_identifier WHERE namespace='FEC committee ID'
), organization_classes AS MATERIALIZED (
    SELECT e.id,e.name,e.name_source_id,e.name_attribute_id,
      coalesce(c.value,CASE WHEN i.entity_id IS NOT NULL THEN 'committee' ELSE 'organization' END) AS kind
    FROM visible_entities e LEFT JOIN committee_ids i ON i.entity_id=e.id
    LEFT JOIN attrs c ON c.entity_id=e.id AND c.series='organization_class'
    WHERE e.kind='organization'
), entities AS MATERIALIZED (
    SELECT o.*,coalesce(j.value,'') jurisdiction FROM organization_classes o
    LEFT JOIN attrs j ON j.entity_id=o.id AND j.series='jurisdiction'
), peer_groups AS MATERIALIZED (
    SELECT DISTINCT e.kind,e.jurisdiction FROM entities e WHERE e.id=ANY((SELECT roots FROM parameters)::uuid[])
), committee_classes AS MATERIALIZED (
    SELECT id,kind AS org_class FROM organization_classes
), donors AS MATERIALIZED (
    SELECT payee,payer,currency,sum(amount) subtotal,bool_and(amount IS NOT NULL) complete,
      bool_and(amount>=0) nonnegative
    FROM transfers GROUP BY payee,payer,currency
), target_transfer_evidence AS MATERIALIZED (
    SELECT v.id,v.fact,t.currency,
        jsonb_agg(jsonb_build_object('source_id',t.source_id,'assertion_id',t.assertion_id)
            ORDER BY t.assertion_id) evidence
    FROM transfers t CROSS JOIN LATERAL (VALUES(t.payer,'spending'),(t.payee,'receipts')) v(id,fact)
    WHERE v.id=ANY((SELECT roots FROM parameters)::uuid[])
    GROUP BY v.id,v.fact,t.currency
), directional_totals AS (
    SELECT v.id,v.fact,d.currency unit,CASE WHEN bool_and(d.complete) THEN sum(d.subtotal) END val
    FROM donors d CROSS JOIN LATERAL (VALUES(d.payer,'spending'),(d.payee,'receipts')) v(id,fact)
    GROUP BY v.id,v.fact,d.currency
), rows AS (
    SELECT n.*,w.evidence FROM directional_totals n LEFT JOIN target_transfer_evidence w
      ON (w.id,w.fact,w.currency)=(n.id,n.fact,n.unit)
), top_source AS (
    SELECT payee,currency, CASE WHEN bool_and(complete AND nonnegative) AND sum(subtotal)>0
        AND bool_and(payer IS NOT NULL AND payer IN (SELECT id FROM entities)) THEN round(max(subtotal)*100/sum(subtotal),4) END value
    FROM donors GROUP BY payee,currency
), starts AS (
    SELECT DISTINCT ON (payer) payer,booked_on,source_id,assertion_id FROM transfers
    WHERE booked_on IS NOT NULL AND (payer=ANY((SELECT roots FROM parameters)::uuid[]) OR payer IN (SELECT entity_id FROM attrs WHERE series='formation'))
    ORDER BY payer,booked_on,assertion_id
), trace_links AS MATERIALIZED (
    SELECT ranked.payee,ranked.payer,ranked.currency,ranked.org_class
    FROM (
      SELECT d.payee,d.payer,d.currency,payer.org_class,
        row_number() OVER(PARTITION BY d.payee,d.currency ORDER BY d.payer NULLS LAST) AS payer_order
      FROM donors d JOIN committee_classes recipient ON recipient.id=d.payee AND recipient.org_class='committee'
      LEFT JOIN committee_classes payer ON payer.id=d.payer
    ) ranked
    WHERE ranked.payer_order<=8
), receipt_paths AS (
    SELECT l.payee root,1 step,l.payer,l.currency,l.payee,
      ARRAY[l.payee,l.payer] visited,l.org_class,l.payer=l.payee cycle
    FROM trace_links l
    WHERE l.payee IN (SELECT e.id FROM entities e JOIN peer_groups g USING(kind,jurisdiction) WHERE e.kind='committee')
    UNION ALL
    SELECT p.root,p.step+1,l.payer,l.currency,l.payee,
      p.visited||l.payer,l.org_class,l.payer=ANY(p.visited)
    FROM receipt_paths p JOIN trace_links l ON (l.payee,l.currency)=(p.payer,p.currency)
    WHERE NOT p.cycle AND p.step<3 AND p.org_class='committee'
), trace_targets AS MATERIALIZED (
    SELECT DISTINCT t.payee,t.payer,t.currency FROM receipt_paths t
    WHERE t.root=ANY((SELECT roots FROM parameters)::uuid[]) AND NOT t.cycle AND t.org_class NOT IN ('organization','committee')
), trace_pointers AS MATERIALIZED (
    SELECT t.payee,t.payer,t.currency,
        jsonb_agg(jsonb_build_object('assertion_id',t.assertion_id,'source_id',t.source_id) ORDER BY t.assertion_id) evidence
    FROM transfers t JOIN trace_targets s USING(payee,payer,currency)
    GROUP BY t.payee,t.payer,t.currency
), numeric_rows AS (
    SELECT * FROM rows
    UNION ALL SELECT org.id,'shared_infrastructure','items',count(*) FILTER (WHERE item.committee_count>1)::numeric,
      jsonb_agg(cites.records) FROM api.infrastructure_in_period(NULL,NULL) item
      CROSS JOIN LATERAL unnest(item.committee_ids) org(id)
      CROSS JOIN LATERAL (SELECT jsonb_agg(jsonb_build_object('source_id',l.source_id,'source_anchor','participant-line-'||l.line)) records
         FROM jsonb_to_recordset(item.evidence) l(committee uuid,source_id uuid,line integer)) cites
      GROUP BY org.id
    UNION ALL SELECT t.root,'committee_layers',t.currency,(max(t.step)-1)::numeric,
        jsonb_agg(p.evidence ORDER BY t.step,t.visited) FROM receipt_paths t
      LEFT JOIN trace_pointers p USING(payee,payer,currency)
      WHERE NOT t.cycle AND t.org_class NOT IN ('organization','committee') GROUP BY t.root,t.currency
    UNION ALL SELECT t.payee,'top_source_share',t.currency,t.value,r.evidence
      FROM top_source t JOIN rows r ON r.id=t.payee AND r.fact='receipts' AND r.unit=t.currency
    UNION ALL SELECT f.entity_id,'age_at_first_spending','days',(s.booked_on-f.value::date)::numeric,
      jsonb_build_array(jsonb_build_object('source_id',s.source_id,'assertion_id',s.assertion_id),
                        jsonb_build_object('source_id',f.source_id,'attribute_id',f.id))
    FROM attrs f JOIN starts s ON s.payer=f.entity_id WHERE f.series='formation' AND f.value ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
), measured AS MATERIALIZED (
    SELECT n.*, e.kind,e.jurisdiction,row_number() OVER () AS measurement
    FROM numeric_rows n JOIN entities e USING(id)
    WHERE (e.kind,e.jurisdiction) IN (SELECT g.kind,g.jurisdiction FROM peer_groups g)
      AND n.val IS NOT NULL AND (n.fact NOT IN ('age_at_first_spending','committee_layers') OR e.kind='committee')
), distributions AS (
    SELECT kind,jurisdiction,fact,unit,count(*) n,percentile_disc(ARRAY[0,.25,.5,.75,1]::float8[]) WITHIN GROUP (ORDER BY val) points
    FROM measured WHERE jurisdiction<>'' GROUP BY kind,jurisdiction,fact,unit
), scored AS (
    SELECT m.measurement,m.id,m.fact,m.unit,m.val,m.kind,m.jurisdiction,
      cume_dist() OVER(PARTITION BY kind,jurisdiction,fact,unit ORDER BY val)::numeric position FROM measured m
), combined AS (
    SELECT n.id,n.fact,n.unit,n.val::text value,coalesce(d.n,0) n,n.position,d.points,m.evidence
    FROM scored n JOIN measured m USING(measurement)
    LEFT JOIN distributions d ON (d.kind,d.jurisdiction,d.fact,d.unit)=(n.kind,n.jurisdiction,n.fact,n.unit)
    WHERE n.id=ANY((SELECT roots FROM parameters)::uuid[])
    UNION ALL SELECT e.id,'name','',e.name,0,NULL,NULL,jsonb_build_array(jsonb_build_object('source_id',e.name_source_id,'attribute_id',e.name_attribute_id))
      FROM entities e WHERE e.id=ANY((SELECT roots FROM parameters)::uuid[])
    UNION ALL SELECT f.entity_id,f.series,'',f.value,0,NULL,NULL,jsonb_build_array(jsonb_build_object('source_id',f.source_id,'attribute_id',f.id))
      FROM attrs f WHERE f.entity_id=ANY((SELECT roots FROM parameters)::uuid[]) AND f.series IN ('formation','scheduled_election','report_due','donor_disclosure','candidate_supported','candidate_opposed','organization_class','jurisdiction')
    UNION ALL SELECT o.entity_id,'objective','',coalesce(o.quotation,o.code||' · '||o.label),0,NULL,NULL,
      jsonb_build_array(jsonb_build_object('source_id',o.source_id,'objective_ordinal',o.ordinal::text))
      FROM api.stated_objective o WHERE o.entity_id=ANY((SELECT roots FROM parameters)::uuid[]) AND o.form IN ('quotation','code')
    UNION ALL SELECT s.payer,'first_spending','',s.booked_on::text,0,NULL,NULL,
      jsonb_build_array(jsonb_build_object('source_id',s.source_id,'assertion_id',s.assertion_id)) FROM starts s WHERE s.payer=ANY((SELECT roots FROM parameters)::uuid[])
    UNION ALL SELECT r.payee,'first_receipt','',r.booked_on::text,0,NULL,NULL,
      jsonb_build_array(jsonb_build_object('source_id',r.source_id,'assertion_id',r.assertion_id))
      FROM (SELECT DISTINCT ON(payee) payee,booked_on,source_id,assertion_id FROM transfers
            WHERE payee=ANY((SELECT roots FROM parameters)::uuid[]) AND booked_on IS NOT NULL ORDER BY payee,booked_on,assertion_id) r
), comparison AS (
    SELECT e.id AS entity_id,e.name AS entity_name,e.kind AS org_class,e.jurisdiction,
        c.fact,c.unit,c.value,c.n::text AS population,c.position::text AS placement,
        CASE WHEN c.points IS NOT NULL THEN
            ARRAY(SELECT trim_scale(p.value)::text FROM unnest(c.points) WITH ORDINALITY p(value,ordinal) ORDER BY p.ordinal)
        END AS quartiles,c.evidence
    FROM combined c JOIN entities e ON e.id=c.id
), diagram_x AS MATERIALIZED (
    SELECT t.payer,t.currency,t.amount FROM admitted_transfers t WHERE t.currency=ANY(currencies)
), boundaries AS (
    SELECT x.currency,percentile_disc(ARRAY[lower_cut,upper_cut]::double precision[])
        WITHIN GROUP (ORDER BY abs(x.amount)) AS cutoff
    FROM diagram_x x WHERE x.amount IS NOT NULL GROUP BY x.currency
), payer_totals AS (
    SELECT x.payer,x.currency,sum(abs(x.amount)) AS gross,bool_and(x.amount IS NOT NULL) AS complete
    FROM diagram_x x WHERE x.payer=ANY(payers) GROUP BY x.payer,x.currency
), diagram AS (
    SELECT t.payer,t.currency,b.cutoff[1]::text AS small,b.cutoff[2]::text AS medium,t.gross::text AS gross,t.complete
    FROM payer_totals t LEFT JOIN boundaries b ON b.currency=t.currency
)
SELECT CASE WHEN (SELECT compare FROM parameters) AND (SELECT yes FROM allowed) THEN coalesce((
           SELECT jsonb_agg(to_jsonb(c) ORDER BY c.entity_id,c.fact,c.unit,c.value) FROM comparison c
       ),'[]'::jsonb) ELSE '[]'::jsonb END AS comparison,
       CASE WHEN (SELECT draw FROM parameters) AND (SELECT yes FROM allowed) THEN coalesce((
           SELECT jsonb_agg(to_jsonb(d) ORDER BY d.payer,d.currency) FROM diagram d
       ),'[]'::jsonb) ELSE '[]'::jsonb END AS diagram
$analysis$;
REVOKE ALL ON FUNCTION core.synthetic_live_profile_analysis(uuid[],uuid[],text[],double precision,double precision) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION core.synthetic_live_profile_analysis(uuid[],uuid[],text[],double precision,double precision)
    TO em_funding_lookup;

CREATE FUNCTION api.synthetic_profile_analysis(
    target uuid, payers uuid[], currencies text[], lower_cut double precision, upper_cut double precision
) RETURNS TABLE(comparison jsonb,diagram jsonb)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $analysis$
SELECT a.comparison,a.diagram
FROM core.synthetic_live_profile_analysis(ARRAY[target],payers,currencies,lower_cut,upper_cut) a
WHERE target IS NOT NULL;
$analysis$;
ALTER FUNCTION api.synthetic_profile_analysis(uuid,uuid[],text[],double precision,double precision) OWNER TO em_funding_lookup;
REVOKE ALL ON FUNCTION api.synthetic_profile_analysis(uuid,uuid[],text[],double precision,double precision) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION api.synthetic_profile_analysis(uuid,uuid[],text[],double precision,double precision)
    TO em_reader,em_demo_reader;

CREATE OR REPLACE FUNCTION api.synthetic_profile_comparison(
    targets uuid[], category text, date_from date, date_to date, place_key text, role_key text
) RETURNS TABLE(entity_id uuid,entity_name text,org_class text,jurisdiction text,fact text,unit text,
    value text,population bigint,placement numeric,quartiles numeric[],evidence jsonb)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $comparison$
SELECT fields.*
FROM core.synthetic_live_profile_analysis(
    CASE WHEN category IS NULL AND date_from IS NULL AND date_to IS NULL AND place_key IS NULL AND role_key IS NULL
         THEN targets END,
    NULL,NULL,NULL,NULL
) profile
CROSS JOIN LATERAL jsonb_to_recordset(profile.comparison) fields(
    entity_id uuid,entity_name text,org_class text,jurisdiction text,fact text,unit text,value text,
    population bigint,placement numeric,quartiles numeric[],evidence jsonb
)
ORDER BY fields.entity_id,fields.fact,fields.unit,fields.value;
$comparison$;

CREATE OR REPLACE FUNCTION api.synthetic_profile_diagram_basis(
    payers uuid[], currencies text[], lower_cut double precision, upper_cut double precision
) RETURNS TABLE(payer uuid,currency text,small numeric,medium numeric,gross numeric,complete boolean)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $diagram$
SELECT fields.*
FROM core.synthetic_live_profile_analysis(NULL,payers,currencies,lower_cut,upper_cut) profile
CROSS JOIN LATERAL jsonb_to_recordset(profile.diagram) fields(
    payer uuid,currency text,small numeric,medium numeric,gross numeric,complete boolean
);
$diagram$;
