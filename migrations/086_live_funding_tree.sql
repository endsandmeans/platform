-- The lookup role can seed indexed candidates. It cannot write records and
-- the web roles cannot assume it. Published views still admit every result.
DO $$
BEGIN
    IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname='em_funding_lookup') THEN
        CREATE ROLE em_funding_lookup NOLOGIN;
    END IF;
END $$;
GRANT em_demo_reader TO em_funding_lookup;
GRANT USAGE ON SCHEMA core,api TO em_funding_lookup;
GRANT SELECT(dataset,id,subject,object) ON core.assertion TO em_funding_lookup;


CREATE FUNCTION core.funding_claims(from_ids uuid[],to_ids uuid[])
RETURNS uuid[] LANGUAGE sql STABLE AS $$
WITH members AS MATERIALIZED (
    SELECT id,id AS canonical_id FROM unnest(coalesce(from_ids,'{}') || coalesce(to_ids,'{}')) q(id)
    UNION
    SELECT r.origin,r.survivor FROM api.entity_redirect r
    WHERE r.dataset='synthetic' AND (r.survivor=ANY(from_ids) OR r.survivor=ANY(to_ids))
)
SELECT ARRAY(
    SELECT a.id FROM core.assertion a
    WHERE a.dataset='synthetic' AND a.subject=ANY(ARRAY(SELECT id FROM members WHERE canonical_id=ANY(from_ids)))
    UNION
    SELECT a.id FROM core.assertion a
    WHERE a.dataset='synthetic' AND a.object=ANY(ARRAY(SELECT id FROM members WHERE canonical_id=ANY(to_ids)))
    ORDER BY 1
)
$$;
REVOKE ALL ON FUNCTION core.funding_claims(uuid[],uuid[]) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION core.funding_claims(uuid[],uuid[]) TO em_funding_lookup;

CREATE TYPE core.funding_posting AS (assertion_id uuid,source_id uuid,payer uuid,payee uuid,amount numeric,currency text,predicate text,
    first_period text,last_period text,quoted_purpose text,purpose_code text,independent_expenditure boolean,
    indicator text,candidate text,undisclosed boolean,unreconciled boolean,
    payee_name text,name_source_id uuid,name_attribute_id uuid);

CREATE FUNCTION core.funding_postings(ids uuid[])
RETURNS SETOF core.funding_posting
LANGUAGE sql STABLE AS $$
WITH candidates AS MATERIALIZED (
    SELECT a.* FROM unnest(ids) k(id)
    JOIN LATERAL (SELECT a.* FROM core.assertion a
        WHERE (a.dataset,a.id)=('synthetic',k.id) OFFSET 0) a ON true
), organizations AS MATERIALIZED (SELECT * FROM api.entity WHERE dataset='synthetic'),
    members AS MATERIALIZED (
        SELECT dataset,id,id AS canonical_id,kind,name,name_source_id,name_attribute_id FROM organizations
        UNION ALL
        SELECT r.dataset,r.origin,r.survivor,e.kind,e.name,e.name_source_id,e.name_attribute_id
        FROM api.entity_redirect r JOIN organizations e ON (e.dataset,e.id)=(r.dataset,r.survivor)
    ),
    sources AS MATERIALIZED (SELECT dataset,id FROM api.source),
    suppressed AS MATERIALIZED (
        SELECT dataset,family FROM core.active_suppression WHERE kind='assertion'
    ),
    hidden AS MATERIALIZED (SELECT dataset,id FROM core.hidden_source),
    admitted AS MATERIALIZED (
    SELECT a.dataset AS db_dataset,a.id,a.source_id,payer.canonical_id AS subject,payee.canonical_id AS object,a.predicate,
           api.period_label(a.effective_from,a.partial_from) AS effective_start_period,
           api.period_label(a.effective_to,a.partial_to) AS effective_end_period,
           payer.kind, payee.name, payee.name_source_id, payee.name_attribute_id
    FROM candidates a
    JOIN members payer ON (payer.dataset,payer.id)=(a.dataset::text,a.subject)
    JOIN members payee ON (payee.dataset,payee.id)=(a.dataset::text,a.object)
    JOIN sources source ON (source.dataset,source.id)=(a.dataset::text,a.source_id)
    JOIN LATERAL (
        SELECT r.decision FROM core.claim_review r
        WHERE (r.dataset,r.assertion_id)=(a.dataset,a.id) ORDER BY r.id DESC LIMIT 1
    ) review ON true
    WHERE a.classification='documented' AND review.decision='accept'
      AND a.predicate NOT IN ('pursues','beneficiary_of','benefits_from','potentially_benefits_from','has_beneficiary',
          'causes','caused_by','contributes_to_outcome')
      AND (a.dataset,a.claim_key) NOT IN (SELECT dataset,family FROM suppressed)
      AND NOT EXISTS (SELECT FROM core.assertion later WHERE
          (later.dataset,later.claim_key)=(a.dataset,a.claim_key) AND later.revision>a.revision)
      AND NOT EXISTS (
          SELECT FROM core.citation c
          WHERE (c.dataset,c.assertion_id)=(a.dataset,a.id) AND (
            (c.dataset,c.source_id) IN (SELECT dataset,id FROM hidden)
            OR (c.stance='challenges' AND (c.dataset::text,c.source_id) IN (SELECT dataset,id FROM sources))))
), unbalanced AS MATERIALIZED (SELECT id FROM api.unreconciled_assertion)
SELECT a.id,a.source_id,a.subject,a.object,t.amount,t.currency,a.predicate,
    coalesce(a.effective_start_period,a.effective_end_period,api.period_label(t.booked_on,t.booked_period)),
    coalesce(a.effective_end_period,a.effective_start_period,api.period_label(t.booked_on,t.booked_period)),
    CASE WHEN primary_source THEN line.value->>(fields.map->>'purpose') END,
    CASE WHEN primary_source THEN line.value->>(fields.map->>'purpose_code') END,
    CASE WHEN primary_source THEN coalesce(line.value->>(fields.map->>'expenditure_type')=fields.map->>'independent_expenditure_code',false) END,
    CASE WHEN primary_source AND line.value->>(fields.map->>'indicator') IN ('support','oppose') THEN line.value->>(fields.map->>'indicator') END,
    CASE WHEN primary_source THEN line.value->>(fields.map->>'candidate') END,
    (primary_source AND coalesce(line.value->>(fields.map->>'payer_status')='not_disclosed',false)) OR a.kind='undisclosed_source',
    u.id IS NOT NULL,a.name,a.name_source_id,a.name_attribute_id
FROM admitted a
JOIN LATERAL (
    SELECT t.* FROM core.transfer t
    WHERE (t.dataset,t.assertion_id)=(a.db_dataset,a.id)
      AND NOT EXISTS (
          SELECT FROM core.transfer later
          WHERE (later.dataset,later.namespace,later.transaction_key)=(t.dataset,t.namespace,t.transaction_key)
            AND later.version>t.version)
    OFFSET 0
) t ON true
JOIN LATERAL (SELECT s.original,s.source_kind='primary' AS primary_source,s.terms_key
    FROM core.source_record s WHERE (s.dataset,s.id)=(a.db_dataset,a.source_id) OFFSET 0) s ON true
JOIN core.admitted_terms terms USING(terms_key)
CROSS JOIN LATERAL (SELECT terms.policy->'diagram_fields' AS map) fields
CROSS JOIN LATERAL (SELECT s.original->(fields.map->>'lines')->t.transaction_key AS value) line
LEFT JOIN unbalanced u ON u.id=a.id
$$;
GRANT SELECT ON core.assertion,core.claim_review,core.active_suppression,core.citation,core.hidden_source,core.transfer,core.source_record,core.admitted_terms TO em_funding_lookup;
REVOKE ALL ON FUNCTION core.funding_postings(uuid[]) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION core.funding_postings(uuid[]) TO em_funding_lookup;

-- A candidate page is only a probe. Advance past it until the selected
-- number of admitted lines is found or the candidate keys are exhausted.
CREATE FUNCTION core.selected_funding_postings(parents uuid[], category text, date_from date, date_to date,
    place_key text, role_key text, outgoing boolean, row_limit integer, after_id uuid)
RETURNS SETOF core.funding_posting
LANGUAGE plpgsql STABLE AS $$
DECLARE
    candidates uuid[] := core.funding_claims(CASE WHEN outgoing THEN parents END,parents);
    remaining integer := greatest(0,least(row_limit,(SELECT (m.definition#>>'{parameters,maximumLines}')::integer+1
        FROM api.metric_definition m WHERE m.metric='funding_tree' AND m.version=1)));
    batch_size integer := greatest(32,2*remaining);
    batch_start integer := 1;
    admitted_count integer;
BEGIN
    IF after_id IS NOT NULL THEN
        candidates := ARRAY(SELECT id FROM unnest(candidates) item(id) WHERE id>after_id ORDER BY id);
    END IF;
    WHILE remaining>0 AND batch_start<=cardinality(candidates) LOOP
        RETURN QUERY SELECT p.*
        FROM core.funding_postings(candidates[batch_start:batch_start+batch_size-1]) p
        WHERE ((outgoing AND NOT p.undisclosed AND p.payer=ANY(parents)) OR (p.undisclosed AND p.payee=ANY(parents)))
          AND (category IS NULL OR p.predicate=category)
          AND api.matches_period(p.first_period,p.last_period,date_from,date_to)
          AND ((place_key IS NULL AND role_key IS NULL) OR EXISTS (
              SELECT FROM api.place g WHERE g.assertion_id=p.assertion_id
              AND api.matches_place(place_key,g.place_id,g.place) AND (role_key IS NULL OR g.role=role_key)))
        ORDER BY p.assertion_id LIMIT remaining;
        GET DIAGNOSTICS admitted_count = ROW_COUNT;
        batch_start := batch_start + batch_size;
        remaining := remaining - admitted_count;
    END LOOP;
END $$;
REVOKE ALL ON FUNCTION core.selected_funding_postings(uuid[],text,date,date,text,text,boolean,integer,uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION core.selected_funding_postings(uuid[],text,date,date,text,text,boolean,integer,uuid) TO em_funding_lookup;

CREATE FUNCTION api.funding_tree_live_level(parents uuid[],category text,date_from date,date_to date,place_key text,role_key text,
    outgoing boolean,row_limit integer,small_share numeric,after_id uuid,include_shares boolean)
RETURNS TABLE(assertion_id uuid,source_id uuid,payer uuid,payee uuid,payee_name text,name_source_id uuid,name_attribute_id uuid,
    amount text,currency text,first_period text,last_period text,out_share text,in_share text,small boolean,undisclosed boolean,
    unreconciled boolean,purpose text,purpose_code text,independent_expenditure boolean,indicator text,candidate text,shares_complete boolean)
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path=pg_catalog
SET join_collapse_limit=1
SET from_collapse_limit=1
SET enable_nestloop=on
SET enable_mergejoin=off
SET work_mem='32MB'
SET plan_cache_mode=force_custom_plan
AS $$
WITH allowed AS MATERIALIZED (
    SELECT pg_has_role(CASE current_setting('role') WHEN 'none' THEN session_user ELSE current_setting('role') END,
                      'em_demo_reader','member') AS demo
), selected AS MATERIALIZED (
    SELECT p.* FROM allowed
    CROSS JOIN LATERAL core.selected_funding_postings(
        CASE WHEN allowed.demo THEN parents END,category,date_from,date_to,place_key,role_key,outgoing,row_limit,after_id) p
    WHERE allowed.demo
), parties AS MATERIALIZED (
    SELECT array_agg(DISTINCT s.payer) FILTER (WHERE NOT s.undisclosed) senders,
           array_agg(DISTINCT s.payee) recipients FROM selected s WHERE include_shares
), denominator_claims AS MATERIALIZED (
    SELECT core.funding_claims(senders,recipients) ids FROM parties WHERE recipients IS NOT NULL
), scoped AS MATERIALIZED (
    SELECT p.* FROM denominator_claims d CROSS JOIN LATERAL core.funding_postings(d.ids) p
    WHERE (category IS NULL OR p.predicate=category)
      AND api.matches_period(p.first_period,p.last_period,date_from,date_to)
      AND ((place_key IS NULL AND role_key IS NULL) OR EXISTS (
          SELECT FROM api.place g WHERE g.assertion_id=p.assertion_id
            AND api.matches_place(place_key,g.place_id,g.place) AND (role_key IS NULL OR g.role=role_key)))
), admitted_receipts AS (
    SELECT p.payee,p.currency,p.amount,p.unreconciled FROM scoped p
    UNION ALL
    SELECT l.committee,l.currency,l.amount,false
    FROM api.contributor_receipts i CROSS JOIN LATERAL jsonb_to_recordset(i.records)
      l(committee uuid,amount numeric,currency text,source_id uuid,line integer,day date)
    WHERE (category IS NULL OR category='funds') AND place_key IS NULL AND role_key IS NULL
      AND (date_from IS NULL OR l.day>=date_from) AND (date_to IS NULL OR l.day<=date_to)
), receipts AS (
    SELECT p.payee,p.currency,sum(p.amount) total FROM admitted_receipts p
    WHERE p.payee=ANY((SELECT recipients FROM parties)::uuid[])
    GROUP BY p.payee,p.currency
    HAVING bool_and(p.amount IS NOT NULL AND p.amount>=0 AND NOT p.unreconciled) AND sum(p.amount)>0
), spending AS (
    SELECT p.payer,p.currency,sum(p.amount) total FROM scoped p
    WHERE NOT p.undisclosed AND p.payer=ANY((SELECT senders FROM parties)::uuid[])
    GROUP BY p.payer,p.currency
    HAVING bool_and(p.amount IS NOT NULL AND p.amount>=0 AND NOT p.unreconciled) AND sum(p.amount)>0
)
SELECT s.assertion_id,s.source_id,CASE WHEN NOT s.undisclosed THEN s.payer END,s.payee,s.payee_name,s.name_source_id,s.name_attribute_id,
    s.amount::text,s.currency,s.first_period,s.last_period,
    round(100*s.amount/o.total,4)::text,round(100*s.amount/i.total,4)::text,
    coalesce(s.amount<o.total*small_share,false),s.undisclosed,s.unreconciled,s.quoted_purpose,s.purpose_code,
    s.independent_expenditure,s.indicator,s.candidate,include_shares
FROM selected s
LEFT JOIN receipts i ON (i.payee,i.currency)=(s.payee,s.currency)
LEFT JOIN spending o ON NOT s.undisclosed AND (o.payer,o.currency)=(s.payer,s.currency)
ORDER BY s.assertion_id
$$;
ALTER FUNCTION api.funding_tree_live_level(uuid[],text,date,date,text,text,boolean,integer,numeric,uuid,boolean) OWNER TO em_funding_lookup;
REVOKE ALL ON FUNCTION api.funding_tree_live_level(uuid[],text,date,date,text,text,boolean,integer,numeric,uuid,boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION api.funding_tree_live_level(uuid[],text,date,date,text,text,boolean,integer,numeric,uuid,boolean) TO em_reader,em_demo_reader;

CREATE OR REPLACE FUNCTION api.funding_tree_level(parents uuid[],category text,date_from date,date_to date,place_key text,role_key text,
    outgoing boolean,row_limit integer,small_share numeric,after_id uuid)
RETURNS TABLE(assertion_id uuid,source_id uuid,payer uuid,payee uuid,payee_name text,name_source_id uuid,name_attribute_id uuid,
    amount text,currency text,first_period text,last_period text,out_share text,in_share text,small boolean,undisclosed boolean,
    unreconciled boolean,purpose text,purpose_code text,independent_expenditure boolean,indicator text,candidate text)
LANGUAGE sql STABLE AS $$
SELECT row.assertion_id,row.source_id,row.payer,row.payee,row.payee_name,row.name_source_id,row.name_attribute_id,
       row.amount,row.currency,row.first_period,row.last_period,row.out_share,row.in_share,row.small,row.undisclosed,
       row.unreconciled,row.purpose,row.purpose_code,row.independent_expenditure,row.indicator,row.candidate
FROM api.funding_tree_live_level(parents,category,date_from,date_to,place_key,role_key,outgoing,row_limit,small_share,after_id,true) row
$$;
ALTER FUNCTION api.funding_tree_level(uuid[],text,date,date,text,text,boolean,integer,numeric,uuid) OWNER TO CURRENT_USER;
GRANT EXECUTE ON FUNCTION api.funding_tree_level(uuid[],text,date,date,text,text,boolean,integer,numeric,uuid) TO em_reader,em_demo_reader;
