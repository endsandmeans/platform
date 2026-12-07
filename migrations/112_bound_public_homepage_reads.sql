-- Open only the endpoint and source projections needed for each batch of
-- funding candidates. Challenge citations retain their own admission check.
CREATE OR REPLACE FUNCTION core.funding_postings(ids uuid[])
RETURNS SETOF core.funding_posting
LANGUAGE sql STABLE AS $$
WITH candidates AS MATERIALIZED (
    SELECT a.* FROM unnest(ids) k(id)
    JOIN LATERAL (SELECT a.* FROM core.assertion a
        WHERE (a.dataset,a.id)=('synthetic',k.id) OFFSET 0) a ON true
), endpoint_keys AS MATERIALIZED (
    SELECT subject AS id FROM candidates UNION SELECT object FROM candidates
), redirects AS MATERIALIZED (
    SELECT dataset,origin,survivor FROM api.entity_redirect
    WHERE dataset='synthetic' AND origin IN (SELECT id FROM endpoint_keys)
), organizations AS MATERIALIZED (
    SELECT * FROM api.entity WHERE dataset='synthetic' AND id=ANY(ARRAY(
        SELECT id FROM endpoint_keys UNION SELECT survivor FROM redirects
    ))
),
    members AS MATERIALIZED (
        SELECT dataset,id,id AS canonical_id,kind,name,name_source_id,name_attribute_id FROM organizations
        UNION ALL
        SELECT r.dataset,r.origin,r.survivor,e.kind,e.name,e.name_source_id,e.name_attribute_id
        FROM redirects r JOIN organizations e ON (e.dataset,e.id)=(r.dataset,r.survivor)
    ),
    source_keys AS MATERIALIZED (
        SELECT source_id FROM candidates
        UNION
        SELECT c.source_id FROM candidates a JOIN core.citation c ON (c.dataset,c.assertion_id)=(a.dataset,a.id)
        WHERE c.stance='challenges'
    ),
    sources AS MATERIALIZED (
        SELECT dataset,id FROM api.source
        WHERE dataset='synthetic' AND id=ANY(ARRAY(SELECT source_id FROM source_keys))
    ),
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

-- Formation already resolves complete evidence for every qualifying
-- organization. Return the first 25 with their page and keep the 26th as the
-- cursor signal. Other methods may still require an evidence-only read.
CREATE OR REPLACE FUNCTION core.mixed_pattern_summary(
    targets uuid[], selected_method text, after_key text, formation_days integer, donor_share numeric,
    chain_steps integer, days_after integer, receipt_share numeric, spending_share numeric, receipt_days integer,
    evidence_only boolean, include_population boolean
) RETURNS jsonb
LANGUAGE plpgsql STABLE
SET search_path=pg_catalog
SET work_mem='32MB'
SET plan_cache_mode=force_generic_plan
SET enable_nestloop=off
SET join_collapse_limit=1
SET from_collapse_limit=1
SET jit=off
AS $$
DECLARE payload jsonb;
BEGIN
    IF cardinality(targets)>500 THEN
        RAISE EXCEPTION 'At most 500 organizations are allowed' USING ERRCODE='22023';
    END IF;

    SELECT jsonb_build_object('page',coalesce(to_jsonb(page),'[]'::jsonb),
                              'counts',coalesce(counts,'{}'::jsonb),'ledger',ledger,
                              'population',candidate_population) INTO payload
    FROM (
WITH entities AS MATERIALIZED (SELECT id,kind FROM api.entity WHERE dataset='synthetic'),
aliases AS MATERIALIZED (SELECT origin,survivor FROM api.entity_redirect WHERE dataset='synthetic'),
registration_attributes AS MATERIALIZED (
    SELECT e.id AS entity_id,a.series,a.value,a.source_id,a.id
    FROM core.pattern_registration_attribute a LEFT JOIN aliases r ON r.origin=a.entity_id
    JOIN entities e ON e.id=coalesce(r.survivor,a.entity_id)
), registration AS MATERIALIZED (
    SELECT entity_id,series,CASE WHEN pg_input_is_valid(value,'date') THEN value::date END AS day,source_id,id
    FROM registration_attributes
    WHERE ((series='formation' AND (selected_method IS NULL OR selected_method='recent_formation'))
        OR (series='scheduled_election' AND (selected_method IS NULL OR selected_method='post_election_disclosure')))
      AND value ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
), org AS MATERIALIZED (
    SELECT e.id,coalesce(a.value,CASE WHEN i.entity_id IS NOT NULL THEN 'committee' ELSE 'organization' END) org_class
    FROM entities e LEFT JOIN registration_attributes a ON a.entity_id=e.id AND a.series='organization_class'
    LEFT JOIN (SELECT DISTINCT entity_id FROM api.entity_identifier WHERE namespace='FEC committee ID') i ON i.entity_id=e.id
    WHERE e.kind='organization'
), coded AS MATERIALIZED (
    SELECT t.assertion_id,coalesce(r.survivor,a.subject) AS payer
    FROM core.expenditure_source_candidate x JOIN core.assertion a
        ON (a.dataset,a.source_id)=('synthetic',x.id)
    JOIN LATERAL (
        SELECT t.assertion_id,t.transaction_key FROM core.transfer t
        WHERE (t.dataset,t.assertion_id)=(a.dataset,a.id) OFFSET 0
    ) t ON true
    JOIN core.source_record s ON (s.dataset,s.id)=(a.dataset,a.source_id)
    JOIN core.admitted_terms terms USING(terms_key)
    LEFT JOIN aliases r ON r.origin=a.subject
    CROSS JOIN LATERAL (SELECT terms.policy->'diagram_fields' AS fields) f
    CROSS JOIN LATERAL (SELECT s.original->(f.fields->>'lines')->t.transaction_key AS line) l
    WHERE (selected_method IS NULL OR selected_method IN ('multi_step_chain','pass_through_spending'))
      AND (l.line->>(f.fields->>'indicator') IN ('support','oppose')
           OR l.line->>(f.fields->>'expenditure_type')=f.fields->>'independent_expenditure_code')
), spending_payers AS MATERIALIZED (SELECT DISTINCT payer FROM coded),
intermediaries AS MATERIALIZED (
    SELECT DISTINCT coalesce(r.survivor,a.subject) AS id
    FROM unnest(core.funding_claims(NULL,ARRAY(SELECT payer FROM spending_payers))) k(id)
    JOIN core.assertion a ON (a.dataset,a.id)=('synthetic',k.id)
    LEFT JOIN aliases r ON r.origin=a.subject
), contributors AS MATERIALIZED (
    SELECT records FROM core.pattern_contributor_receipts()
    WHERE selected_method IS NULL OR selected_method IN ('single_source_committee','pass_through_spending')
),
persons AS MATERIALIZED (
    SELECT l.committee AS payee,l.currency,sum(l.amount) AS amount,
        bool_and(l.amount IS NOT NULL AND l.amount>=0) AS complete,
        jsonb_agg(jsonb_build_object('source_id',l.source_id,'source_anchor','participant-line-'||l.line)
                  ORDER BY l.source_id,l.line) AS cites
    FROM contributors i CROSS JOIN LATERAL jsonb_to_recordset(i.records)
        l(committee uuid,currency text,amount numeric,source_id uuid,line int)
    GROUP BY i.records,l.committee,l.currency
), raw_receipts AS NOT MATERIALIZED (
    SELECT t.assertion_id,coalesce(rp.survivor,a.subject) AS payer,o.id AS payee,t.currency,t.amount
    FROM core.transfer t JOIN core.assertion a ON (a.dataset,a.id)=(t.dataset,t.assertion_id)
    LEFT JOIN aliases rq ON rq.origin=a.object
    JOIN org o ON o.id=coalesce(rq.survivor,a.object) AND o.org_class='committee'
    LEFT JOIN aliases rp ON rp.origin=a.subject
    WHERE NOT evidence_only AND (selected_method IS NULL OR selected_method='single_source_committee')
      AND t.dataset='synthetic' AND a.classification='documented'
), buckets AS MATERIALIZED (
    SELECT r.payee,r.currency,min(r.payer::text)::uuid AS payer,
        bool_and(r.amount IS NOT NULL AND r.amount>=0) AND min(r.payer::text)=max(r.payer::text)
            AND NOT EXISTS(SELECT FROM persons p WHERE (p.payee,p.currency)=(r.payee,r.currency)) AS simple,
        (min(r.assertion_id::text) FILTER (WHERE r.amount>0))::uuid AS witness
    FROM raw_receipts r GROUP BY r.payee,r.currency
), detailed_keys AS MATERIALIZED (
    SELECT assertion_id FROM coded
    UNION SELECT id FROM unnest(core.funding_claims(
        ARRAY(SELECT entity_id FROM registration WHERE series='formation'),
        ARRAY(SELECT entity_id FROM registration WHERE series='scheduled_election'
              UNION SELECT payer FROM spending_payers UNION SELECT id FROM intermediaries
              UNION SELECT payee FROM buckets WHERE NOT simple
              UNION SELECT id FROM unnest(targets::uuid[]) target(id)))) x(id)
), keys AS MATERIALIZED (
    SELECT assertion_id FROM detailed_keys
    UNION SELECT b.witness FROM buckets b JOIN org o ON o.id=b.payer WHERE b.simple AND b.witness IS NOT NULL
), aliases_admitted AS MATERIALIZED (
    SELECT p.assertion_id,p.source_id,coalesce(rp.survivor,p.payer) payer,coalesce(rq.survivor,p.payee) payee,p.currency,p.amount
    FROM core.funding_count_receipts(ARRAY(SELECT assertion_id FROM keys)) p
    LEFT JOIN aliases rp ON rp.origin=p.payer LEFT JOIN aliases rq ON rq.origin=p.payee
), admitted AS MATERIALIZED (
    SELECT p.* FROM aliases_admitted p JOIN entities sender ON sender.id=p.payer JOIN entities recipient ON recipient.id=p.payee
), unresolved AS MATERIALIZED (
    SELECT b.payee,b.currency,b.payer FROM buckets b JOIN org o ON o.id=b.payer
    WHERE b.simple AND b.witness IS NOT NULL
      AND NOT EXISTS(SELECT FROM admitted a WHERE a.assertion_id=b.witness)
), retry AS MATERIALIZED (
    SELECT core.funding_claims(NULL,array_agg(DISTINCT payee)) AS ids FROM unresolved HAVING count(*)>0
), witnesses AS (
    SELECT b.payee FROM buckets b JOIN admitted a ON a.assertion_id=b.witness JOIN org o ON o.id=b.payer
    WHERE b.simple
    UNION
    SELECT u.payee FROM retry q CROSS JOIN LATERAL core.funding_count_receipts(q.ids) p
    LEFT JOIN aliases rp ON rp.origin=p.payer LEFT JOIN aliases rq ON rq.origin=p.payee
    JOIN unresolved u ON (u.payee,u.payer,u.currency)=(coalesce(rq.survivor,p.payee),coalesce(rp.survivor,p.payer),p.currency)
    WHERE p.amount>0
), scoped AS MATERIALIZED (
    SELECT p.*,t.booked_on,
        jsonb_build_object('source_id',p.source_id,'assertion_id',p.assertion_id) AS cite,
        CASE WHEN s.source_kind='primary' THEN s.original->(terms.policy#>>'{diagram_fields,lines}')->t.transaction_key END AS line,
        terms.policy->'diagram_fields' AS fields
    FROM detailed_keys k JOIN admitted p USING(assertion_id)
    JOIN LATERAL (
        SELECT t.booked_on,t.transaction_key FROM core.transfer t
        WHERE (t.dataset,t.assertion_id)=('synthetic',p.assertion_id) OFFSET 0
    ) t ON true
    JOIN LATERAL (
        SELECT s.source_kind,s.original,s.terms_key FROM core.source_record s
        WHERE (s.dataset,s.id)=('synthetic',p.source_id) OFFSET 0
    ) s ON true
    JOIN core.admitted_terms terms USING(terms_key)
), starts AS (
    SELECT DISTINCT ON (s.payer) s.* FROM scoped s
    WHERE EXISTS(SELECT FROM registration r WHERE r.entity_id=s.payer AND r.series='formation')
      AND NOT EXISTS(SELECT FROM scoped x WHERE x.payer=s.payer AND x.booked_on IS NULL)
    ORDER BY s.payer,s.booked_on,s.assertion_id
), funding AS (
    SELECT t.payee,t.payer,t.currency,
        array_agg(t.booked_on) FILTER (WHERE t.amount>0 AND t.payer<>t.payee) AS days,
        sum(t.amount) AS amount,bool_and(t.amount IS NOT NULL AND t.amount>=0 AND o.id IS NOT NULL) AS complete,
        jsonb_agg(t.cite ORDER BY t.assertion_id) FILTER (WHERE t.payee=ANY(targets::uuid[])) AS cites
    FROM scoped t LEFT JOIN org o ON o.id=t.payer
    WHERE EXISTS(SELECT FROM spending_payers p WHERE p.payer=t.payee)
       OR t.payee=ANY(targets::uuid[])
       OR EXISTS(SELECT FROM buckets b WHERE (b.payee,b.currency)=(t.payee,t.currency) AND NOT b.simple)
    GROUP BY t.payee,t.payer,t.currency
), donors AS MATERIALIZED (
    SELECT payee,currency,days,amount,complete,cites FROM funding
    UNION ALL SELECT payee,currency,NULL::date[],amount,complete,cites FROM persons
), concentration AS MATERIALIZED (
    SELECT payee,currency,max(amount) AS largest,sum(amount) AS total,jsonb_agg(cites ORDER BY cites) AS cites
    FROM donors GROUP BY payee,currency HAVING bool_and(complete) AND sum(amount)>0
), donor_sources AS (
    SELECT s.payee,s.source_id,s.assertion_id,NULL::int AS line,s.cite
    FROM scoped s JOIN org o ON o.id=s.payer
    WHERE EXISTS (SELECT FROM registration r WHERE r.entity_id=s.payee AND r.series='scheduled_election')
    UNION ALL
    SELECT p.committee_id,p.source_id,NULL,p.line_no,
        jsonb_build_object('source_id',p.source_id,'source_anchor','participant-line-'||p.line_no)
    FROM core.pattern_contributor_locators() p WHERE p.role='contributor'
      AND EXISTS (SELECT FROM registration r WHERE r.entity_id=p.committee_id AND r.series='scheduled_election')
), donor_dates AS MATERIALIZED (
    SELECT d.*,c.publisher_filed_at AS stamp FROM donor_sources d
    LEFT JOIN api.filing_clock c ON c.source_id=d.source_id
), first_donors AS (
    SELECT DISTINCT ON (d.payee) d.* FROM donor_dates d
    WHERE NOT EXISTS(SELECT FROM donor_dates x WHERE x.payee=d.payee AND x.stamp IS NULL)
    ORDER BY d.payee,d.stamp,d.source_id,d.assertion_id,d.line
), expenditures AS MATERIALIZED (
    SELECT s.*,s.line->>(s.fields->>'indicator') AS indicator,
        s.line->>(s.fields->>'expenditure_type')=s.fields->>'independent_expenditure_code' AS independent_expenditure
    FROM scoped s JOIN coded c USING(assertion_id)
    WHERE s.line->>(s.fields->>'indicator') IN ('support','oppose')
        OR s.line->>(s.fields->>'expenditure_type')=s.fields->>'independent_expenditure_code'
), spending AS (
    SELECT c.payee,c.currency,c.total,sum(x.amount) AS spent,
        c.cites || jsonb_build_array(jsonb_agg(x.cite ORDER BY x.assertion_id)) AS cites
    FROM concentration c JOIN donors d ON (d.payee,d.currency)=(c.payee,c.currency)
    JOIN expenditures x ON (x.payer,x.currency)=(c.payee,c.currency)
      AND x.independent_expenditure AND x.payer<>x.payee
    WHERE d.amount=c.largest AND 100*d.amount >= receipt_share*c.total
      AND NOT EXISTS (SELECT FROM scoped r WHERE (r.payee,r.currency)=(c.payee,c.currency)
                      AND r.line->>(r.fields->>'payer_status')='not_disclosed')
      AND d.days IS NOT NULL AND array_position(d.days,NULL) IS NULL
      AND (x.booked_on IS NULL OR EXISTS (
          SELECT FROM unnest(d.days) paid(day) WHERE x.booked_on-paid.day BETWEEN 0 AND receipt_days))
    GROUP BY c.payee,c.currency,c.total,c.cites
    HAVING bool_and(x.booked_on IS NOT NULL AND x.amount IS NOT NULL AND x.amount>=0)
), chains AS (
    SELECT DISTINCT ON (x.payer,x.currency) x.payer,x.currency,jsonb_build_array(a.cite,b.cite,x.cite) AS cites
    FROM expenditures x JOIN scoped b ON b.payee=x.payer AND b.currency=x.currency
    JOIN scoped a ON a.payee=b.payer AND a.currency=b.currency
    JOIN org origin ON origin.id=a.payer JOIN org mid ON mid.id=b.payer JOIN org vendor ON vendor.id=x.payee
    WHERE x.indicator IN ('support','oppose') AND chain_steps=3
      AND x.amount>0 AND b.amount>0 AND a.amount>0 AND a.booked_on<=b.booked_on AND b.booked_on<=x.booked_on
      AND a.payer<>b.payer AND x.payer<>ALL(ARRAY[a.payer,b.payer])
      AND x.payee<>ALL(ARRAY[a.payer,b.payer,x.payer])
    ORDER BY x.payer,x.currency,a.assertion_id,b.assertion_id,x.assertion_id
), cases AS (
    SELECT r.entity_id,'recent_formation' AS method,'days' AS unit,(s.booked_on-r.day)::text AS observed,
        jsonb_build_array(jsonb_build_object('source_id',r.source_id,'attribute_id',r.id),s.cite) AS evidence
    FROM registration r JOIN starts s ON s.payer=r.entity_id
    WHERE r.series='formation' AND s.booked_on-r.day BETWEEN 0 AND formation_days
    UNION ALL
    SELECT r.entity_id,'post_election_disclosure','days',((d.stamp AT TIME ZONE 'UTC')::date-r.day)::text,
        jsonb_build_array(jsonb_build_object('source_id',r.source_id,'attribute_id',r.id),d.cite)
    FROM registration r JOIN first_donors d ON d.payee=r.entity_id
    WHERE r.series='scheduled_election' AND (d.stamp AT TIME ZONE 'UTC')::date-r.day >= days_after
    UNION ALL SELECT payee,'single_source_committee',currency,round(100*largest/total,4)::text,cites
    FROM concentration WHERE 100*largest >= donor_share*total
    UNION ALL SELECT payee,'pass_through_spending',currency,round(100*spent/total,4)::text,cites
    FROM spending WHERE 100*spent >= spending_share*total
    UNION ALL SELECT payer,'multi_step_chain',currency,chain_steps::text,cites FROM chains
), qualified AS MATERIALIZED (
    SELECT c.* FROM cases c JOIN org o ON o.id=c.entity_id
    WHERE (selected_method IS NULL OR c.method=selected_method)
      AND (o.org_class='committee' OR c.method IN ('multi_step_chain','pass_through_spending'))
), population AS (
    SELECT method,entity_id FROM qualified
    UNION SELECT 'single_source_committee',payee FROM witnesses WHERE donor_share<=100
), page_window AS MATERIALIZED (
    SELECT entity_id FROM population WHERE NOT evidence_only AND method=selected_method
      AND (after_key IS NULL OR entity_id::text COLLATE "C">after_key COLLATE "C")
    ORDER BY entity_id LIMIT 26
)
SELECT (SELECT array_agg(entity_id ORDER BY entity_id) FROM page_window),
       (SELECT jsonb_object_agg(method,n) FROM (
           SELECT method,count(*)::text n FROM population WHERE NOT evidence_only GROUP BY method) counts),
       (SELECT coalesce(jsonb_agg(to_jsonb(q) ORDER BY q.entity_id,q.method,q.unit),'[]'::jsonb)
        FROM qualified q WHERE q.entity_id=ANY(targets::uuid[]) OR (
            NOT evidence_only AND cardinality(targets)=0 AND selected_method='recent_formation'
            AND q.entity_id IN (
                SELECT entity_id FROM page_window ORDER BY entity_id LIMIT 25
            )
        )),
       (SELECT jsonb_object_agg(method,ids) FROM (
           SELECT method,array_agg(entity_id ORDER BY entity_id) ids
           FROM population WHERE include_population AND NOT evidence_only GROUP BY method
       ) population_by_method)
    ) result(page,counts,ledger,candidate_population);
    RETURN CASE WHEN include_population THEN payload ELSE payload-'population' END;
END
$$;
