-- Keep canonical text for search, export and existing v1 clients. Supply typed
-- number tokens to presentation without parsing or modifying a publisher string.
CREATE FUNCTION core.display_tokens(parts jsonb,fields jsonb) RETURNS jsonb
LANGUAGE plpgsql IMMUTABLE PARALLEL SAFE AS $$
DECLARE token text; value jsonb; result jsonb := '[]';
BEGIN
    FOR token IN SELECT jsonb_array_elements_text(parts) LOOP
        value := CASE WHEN left(token,1)='$' THEN fields->substr(token,2) ELSE to_jsonb(token) END;
        IF value IS NULL THEN RAISE EXCEPTION 'Missing display field %',token; END IF;
        result := result || CASE WHEN jsonb_typeof(value)='array' THEN value ELSE jsonb_build_array(value) END;
    END LOOP;
    RETURN result;
END $$;
GRANT EXECUTE ON FUNCTION core.display_tokens(jsonb,jsonb) TO em_reader,em_demo_reader;

CREATE OR REPLACE VIEW api.relationship WITH (security_barrier=true) AS
WITH names AS MATERIALIZED (SELECT dataset,id,name FROM api.entity),
     redirects AS MATERIALIZED (SELECT * FROM api.entity_redirect),
     endpoints AS MATERIALIZED (SELECT dataset,id FROM names UNION ALL SELECT dataset,origin FROM redirects),
     sources AS MATERIALIZED (SELECT dataset,id FROM api.source)
, eligible AS (SELECT a.dataset::text,a.id,a.claim_key,a.revision,a.subject,a.predicate,a.object,
       a.classification::text,a.attribution,a.limitations,
       a.effective_from,a.effective_to,a.methodology,a.source_id,a.locator,
       EXISTS (SELECT FROM core.citation c JOIN sources cs ON cs.id=c.source_id
           WHERE (c.dataset,c.assertion_id)=(a.dataset,a.id) AND c.stance='challenges'
             AND cs.dataset=c.dataset::text) AS challenged,api.period_label(a.effective_from,a.partial_from) AS effective_start_period,
       api.period_label(a.effective_to,a.partial_to) AS effective_end_period,
       review.rule_name AS review_rule,review.rule_version,review.decided_at AS review_time,rule.basis AS review_rule_basis
FROM core.assertion a
JOIN core.latest_assertion_review review ON (review.dataset,review.assertion_id)=(a.dataset,a.id)
LEFT JOIN core.review_rule rule ON (rule.name,rule.version)=(review.rule_name,review.rule_version)
WHERE (a.dataset,a.id) NOT IN (SELECT dataset,id FROM core.suppressed_assertion)
AND (a.dataset,a.id) NOT IN (SELECT c.dataset,c.assertion_id FROM core.citation c
    JOIN core.hidden_source hidden ON (hidden.dataset,hidden.id)=(c.dataset,c.source_id))
AND review.decision='accept' AND a.predicate NOT IN ('pursues','beneficiary_of','benefits_from','potentially_benefits_from','has_beneficiary','causes','caused_by','contributes_to_outcome') AND NOT EXISTS(SELECT FROM core.assertion later WHERE
    (later.dataset,later.claim_key)=(a.dataset,a.claim_key) AND later.revision>a.revision)
AND (a.dataset::text,a.subject) IN (SELECT dataset,id FROM endpoints)
AND (a.dataset::text,a.object) IN (SELECT dataset,id FROM endpoints)
AND (a.dataset::text,a.source_id) IN (SELECT dataset,id FROM sources))
SELECT e.dataset,e.id,e.claim_key,e.revision,coalesce(origin.survivor,e.subject) AS subject,e.predicate,coalesce(destination.survivor,e.object) AS object,e.classification,
       api.render_tokens(template.relationship, fields.identity || jsonb_build_object('financial_detail',
           CASE WHEN t.assertion_id IS NULL THEN '' ELSE api.render_tokens(template.detail,fields.financial) END)) AS statement,e.attribution,e.limitations,
       e.effective_from,e.effective_to,e.methodology,e.source_id,e.locator,e.challenged,e.effective_start_period,e.effective_end_period,
       api.period_precision(e.effective_start_period) AS effective_start_precision,
       api.period_precision(e.effective_end_period) AS effective_end_precision,
       coalesce(e.effective_start_period,e.effective_end_period,t.booking_period) AS filter_start_period,
       coalesce(e.effective_end_period,e.effective_start_period,t.booking_period) AS filter_end_period,
       e.review_rule,e.rule_version AS review_rule_version,e.review_time,e.review_rule_basis,reg.version AS statement_version,
       CASE WHEN t.amount IS NOT NULL THEN core.display_tokens(template.relationship,
           fields.identity || jsonb_build_object('financial_detail',core.display_tokens(template.detail,
               fields.financial || jsonb_build_object('amount',jsonb_build_object('decimal',t.amount::text))))) END AS statement_parts
FROM eligible e CROSS JOIN api.claim_templates reg LEFT JOIN redirects origin ON (origin.dataset,origin.origin)=(e.dataset,e.subject)
LEFT JOIN redirects destination ON (destination.dataset,destination.origin)=(e.dataset,e.object)
LEFT JOIN core.current_transfer_fields t
    ON (t.dataset::text,t.assertion_id)=(e.dataset,e.id) AND NOT e.challenged
CROSS JOIN LATERAL (SELECT reg.contents->'relationship'->e.predicate AS relationship,
    reg.contents->'detail'->(CASE WHEN t.amount IS NULL THEN 'unknown_amount' ELSE 'known_amount' END) AS detail) template
CROSS JOIN LATERAL (SELECT jsonb_build_object(
    'classification',e.classification,'publisher',e.attribution,
    'subject',(SELECT n.name FROM names n WHERE (n.dataset,n.id)=(e.dataset,coalesce(origin.survivor,e.subject))),
    'object',(SELECT n.name FROM names n WHERE (n.dataset,n.id)=(e.dataset,coalesce(destination.survivor,e.object)))
) AS identity, jsonb_build_object('amount',t.amount::text,'currency',t.currency,'category',replace(t.category,'_',' '),
    'dataset_qualifier',api.render_tokens(reg.contents->'detail'->(CASE WHEN e.dataset='synthetic'
        THEN 'synthetic_qualifier' ELSE 'public_qualifier' END),'{}')) AS financial) fields;
