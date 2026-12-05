CREATE TABLE core.claim_template_registry (
    version integer PRIMARY KEY CHECK(version>0), contents jsonb NOT NULL CHECK(jsonb_typeof(contents)='object')
);
CREATE TRIGGER retain_template_version BEFORE UPDATE OR DELETE ON core.claim_template_registry
    FOR EACH ROW EXECUTE FUNCTION core.immutable();
CREATE VIEW api.claim_templates AS SELECT version,contents FROM core.claim_template_registry ORDER BY version DESC LIMIT 1;
GRANT SELECT ON api.claim_templates TO em_reader,em_demo_reader;

-- Tokens are replaced once. Source text never becomes a second template.
CREATE FUNCTION api.render_tokens(parts jsonb,fields jsonb) RETURNS text LANGUAGE plpgsql IMMUTABLE PARALLEL SAFE AS $$
DECLARE token text; result text:='';
BEGIN
    IF jsonb_typeof(parts) IS DISTINCT FROM 'array' THEN RAISE EXCEPTION 'Missing claim template'; END IF;
    FOR token IN SELECT jsonb_array_elements_text(parts) LOOP
        IF left(token,1)='$' THEN
            IF fields->>substr(token,2) IS NULL THEN RAISE EXCEPTION 'Missing claim template field %',token; END IF;
            result:=result||(fields->>substr(token,2));
        ELSE result:=result||token; END IF;
    END LOOP;
    RETURN result;
END $$;
CREATE FUNCTION api.entry_statement(entry_key text,fields jsonb) RETURNS text LANGUAGE sql STABLE AS $$
    SELECT api.render_tokens(contents->'entry'->entry_key,fields) FROM api.claim_templates
$$;
GRANT EXECUTE ON FUNCTION api.render_tokens(jsonb,jsonb),api.entry_statement(text,jsonb) TO em_reader,em_demo_reader;

-- Preserve earlier private extractions. All new assertions contain only structured claim fields.
ALTER TABLE core.assertion RENAME COLUMN statement TO historical_statement;
ALTER TABLE core.assertion ALTER COLUMN historical_statement DROP NOT NULL;
ALTER TABLE core.assertion ADD CONSTRAINT structured_claim_only CHECK(historical_statement IS NULL) NOT VALID;

CREATE FUNCTION core.install_claim_templates(config jsonb) RETURNS void LANGUAGE plpgsql AS $$
DECLARE v integer:=(config->>'version')::integer;
BEGIN
    IF v IS NULL OR v<1 OR NOT (config ?& ARRAY['relationship','attribute','entry','detail']) OR
        EXISTS(SELECT FROM (VALUES ('relationship'),('attribute'),('entry'),('detail')) groups(name)
            WHERE jsonb_typeof(config->groups.name) IS DISTINCT FROM 'object') THEN
        RAISE EXCEPTION 'Missing claim template groups or version';
    END IF;
    IF EXISTS(SELECT FROM jsonb_each(config-'version') groups CROSS JOIN LATERAL jsonb_each(groups.value) rule
        WHERE jsonb_typeof(rule.value)<>'array') THEN RAISE EXCEPTION 'Template must be a token array'; END IF;
    IF EXISTS(SELECT FROM jsonb_each(config-'version') groups CROSS JOIN LATERAL jsonb_each(groups.value) rule
        CROSS JOIN LATERAL jsonb_array_elements(rule.value) token WHERE jsonb_typeof(token)<>'string') THEN
        RAISE EXCEPTION 'Template token must be a string';
    END IF;
    IF NOT ((config->'detail') ?& ARRAY['synthetic_qualifier','public_qualifier','known_amount','unknown_amount']) OR
        EXISTS(SELECT FROM core.relationship_type WHERE name<>'pursues' AND NOT (config->'relationship' ? name))
        OR NOT ((config->'attribute') ?& ARRAY['name','type','description','stated_mission','registration_detail','address','leadership_role'])
        OR NOT ((config->'entry') ?& ARRAY['objective_quotation','objective_code','objective_not_disclosed','official_event','beneficiary','campaign_declaration']) THEN
        RAISE EXCEPTION 'Incomplete claim template registry';
    END IF;
    IF EXISTS(SELECT FROM core.claim_template_registry WHERE version>v OR (version=v AND contents<>config)) THEN
        RAISE EXCEPTION 'Claim template version changed without a new registry version';
    END IF;
    INSERT INTO core.claim_template_registry VALUES(v,config) ON CONFLICT DO NOTHING;
END $$;
CREATE VIEW core.current_transfer_fields AS
SELECT t.dataset,t.assertion_id,t.currency,t.amount,t.category,api.period_label(t.booked_on,t.booked_period) AS booking_period
FROM core.transfer t WHERE NOT EXISTS (SELECT FROM core.transfer later
    WHERE (later.dataset,later.namespace,later.transaction_key)=(t.dataset,t.namespace,t.transaction_key) AND later.version>t.version);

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
       api.render_tokens(reg.contents->'relationship'->e.predicate,jsonb_build_object(
           'classification',e.classification,'publisher',e.attribution,
           'subject',(SELECT n.name FROM names n WHERE (n.dataset,n.id)=(e.dataset,coalesce(origin.survivor,e.subject))),
           'object',(SELECT n.name FROM names n WHERE (n.dataset,n.id)=(e.dataset,coalesce(destination.survivor,e.object))),
           'financial_detail',CASE WHEN t.assertion_id IS NULL THEN '' ELSE api.render_tokens(
               reg.contents->'detail'->(CASE WHEN t.amount IS NULL THEN 'unknown_amount' ELSE 'known_amount' END),
               jsonb_build_object('amount',t.amount::text,'currency',t.currency,'category',replace(t.category,'_',' '),
                   'dataset_qualifier',api.render_tokens(reg.contents->'detail'->(CASE WHEN e.dataset='synthetic'
                       THEN 'synthetic_qualifier' ELSE 'public_qualifier' END),'{}'))) END)) AS statement,e.attribution,e.limitations,
       e.effective_from,e.effective_to,e.methodology,e.source_id,e.locator,e.challenged,e.effective_start_period,e.effective_end_period,
       api.period_precision(e.effective_start_period) AS effective_start_precision,
       api.period_precision(e.effective_end_period) AS effective_end_precision,
       coalesce(e.effective_start_period,e.effective_end_period,t.booking_period) AS filter_start_period,
       coalesce(e.effective_end_period,e.effective_start_period,t.booking_period) AS filter_end_period,
       e.review_rule,e.rule_version AS review_rule_version,e.review_time,e.review_rule_basis,reg.version AS statement_version
FROM eligible e CROSS JOIN api.claim_templates reg LEFT JOIN redirects origin ON (origin.dataset,origin.origin)=(e.dataset,e.subject)
LEFT JOIN redirects destination ON (destination.dataset,destination.origin)=(e.dataset,e.object)
LEFT JOIN core.current_transfer_fields t
    ON (t.dataset::text,t.assertion_id)=(e.dataset,e.id) AND NOT e.challenged;

CREATE OR REPLACE VIEW api.entity_attribute WITH (security_barrier=true) AS
WITH admitted AS MATERIALIZED (SELECT dataset,id,canonical_id FROM core.entity_member), documents AS MATERIALIZED (SELECT dataset,id FROM api.source)
SELECT a.dataset::text,core.attribute_reference(a.entity_id,a.attribute,a.series,a.source_id,a.locator) AS id,e.canonical_id AS entity_id,a.attribute,a.series,a.revision,a.value,a.source_id,a.locator,
    a.classification::text,a.methodology,a.recorded_at,(a.position=1 AND (a.attribute NOT IN ('name','type') OR e.canonical_id=e.id)) AS is_current,
    api.render_tokens(reg.contents->'attribute'->a.attribute,jsonb_build_object('value',a.value)) AS statement,reg.version AS statement_version
FROM core.ranked_attributes a CROSS JOIN api.claim_templates reg JOIN admitted e ON (e.dataset,e.id)=(a.dataset::text,a.entity_id)
JOIN documents d ON (d.dataset,d.id)=(a.dataset::text,a.source_id)
JOIN core.source_record s ON (s.dataset,s.id)=(a.dataset,a.source_id)
JOIN core.admitted_terms t ON t.terms_key=s.terms_key
WHERE a.reviewed AND (a.attribute IN ('name','type','registration_detail') OR
  ((t.policy->'display_attributes') ? a.attribute AND (a.attribute<>'stated_mission' OR EXISTS(
    SELECT FROM api.objective_source_entry o WHERE (o.entity_id,o.source_id,o.quotation)=(a.entity_id,a.source_id,a.value)))));
