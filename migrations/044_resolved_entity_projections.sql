CREATE VIEW core.visible_entity WITH (security_barrier=true) AS
WITH documents AS MATERIALIZED (SELECT id,dataset FROM api.source),
authorized AS MATERIALIZED (
  SELECT x.dataset,x.entity_id FROM core.entity_source x LEFT JOIN documents s
    ON (x.dataset::text,x.source_id)=(s.dataset,s.id)
  GROUP BY x.dataset,x.entity_id HAVING bool_and(s.id IS NOT NULL)
), attributes AS (
  SELECT a.dataset,a.entity_id,
    max(a.value) FILTER (WHERE a.attribute='name') AS name,
    max(a.classification::text) FILTER (WHERE a.attribute='name') AS name_classification,
    max(a.classification::text) FILTER (WHERE a.attribute='type') AS type_classification,
    max(a.value) FILTER (WHERE a.attribute='type') AS kind,
    (max(a.source_id::text) FILTER (WHERE a.attribute='name'))::uuid AS name_source_id,
    (max(a.source_id::text) FILTER (WHERE a.attribute='type'))::uuid AS type_source_id,
    (max(core.attribute_reference(a.entity_id,a.attribute,a.series,a.source_id,a.locator)::text)
        FILTER (WHERE a.attribute='name'))::uuid AS name_attribute_id,
    (max(core.attribute_reference(a.entity_id,a.attribute,a.series,a.source_id,a.locator)::text)
        FILTER (WHERE a.attribute='type'))::uuid AS type_attribute_id
  FROM core.ranked_attributes a WHERE a.position=1 AND a.reviewed AND a.attribute IN ('name','type')
    AND a.dataset=CASE WHEN pg_has_role(current_user,'em_demo_reader','member') THEN 'synthetic'::core.dataset ELSE 'public_record'::core.dataset END
    AND a.source_id IN (SELECT id FROM documents)
  GROUP BY a.dataset,a.entity_id
)
SELECT e.dataset::text,e.id,a.kind,a.name,a.name_source_id,a.name_attribute_id,a.type_source_id,a.type_attribute_id,a.name_classification,a.type_classification
FROM core.entity e JOIN attributes a ON (a.dataset,a.entity_id)=(e.dataset,e.id)
WHERE (e.dataset,e.id) NOT IN (SELECT dataset,target_id FROM core.active_suppression WHERE kind='entity') AND e.publishable AND a.name IS NOT NULL AND a.kind IS NOT NULL
  AND (e.dataset,e.id) IN (SELECT * FROM authorized) AND a.kind NOT IN ('objective','outcome')
  AND (a.kind<>'campaign' OR (e.dataset::text,e.id) IN(SELECT dataset,entity_id FROM core.permitted_campaign_declaration));

-- Resolve chains from their terminal root. If a source or endpoint disappears, no redirect can reveal it.
CREATE VIEW api.permitted_entity_redirect WITH (security_barrier=true) AS
WITH RECURSIVE permitted AS MATERIALIZED (
    SELECT m.dataset::text,m.origin,m.survivor
    FROM core.active_merge m
    JOIN core.identifier_evidence l ON (l.dataset,l.attribute_id)=(m.dataset,m.left_attribute)
    JOIN core.identifier_evidence r ON (r.dataset,r.attribute_id)=(m.dataset,m.right_attribute)
    WHERE (m.dataset::text,m.origin) IN (SELECT dataset,id FROM core.visible_entity)
      AND (m.dataset::text,m.survivor) IN (SELECT dataset,id FROM core.visible_entity)
      AND (m.dataset::text,l.source_id) IN (SELECT dataset,id FROM api.source)
      AND (m.dataset::text,r.source_id) IN (SELECT dataset,id FROM api.source)
      AND NOT EXISTS (SELECT FROM core.suppressed_attribute a WHERE a.dataset=m.dataset AND a.id IN (m.left_attribute,m.right_attribute))
), roots(dataset,origin,survivor) AS (
    SELECT p.* FROM permitted p WHERE NOT EXISTS (SELECT FROM core.active_merge m WHERE (m.dataset::text,m.origin)=(p.dataset,p.survivor))
    UNION ALL SELECT p.dataset,p.origin,r.survivor FROM roots r JOIN permitted p ON (p.dataset,p.survivor)=(r.dataset,r.origin)
) SELECT * FROM roots;
GRANT SELECT ON api.permitted_entity_redirect TO em_reader,em_demo_reader;
-- Keep recursive authorization planning out of every caller's nested joins. This function uses
-- the calling login's rights and the same security-barrier view as a direct reader query.
CREATE FUNCTION api.read_entity_redirects() RETURNS SETOF api.permitted_entity_redirect
LANGUAGE plpgsql STABLE ROWS 16 AS $$
BEGIN RETURN QUERY SELECT * FROM api.permitted_entity_redirect; END $$;
GRANT EXECUTE ON FUNCTION api.read_entity_redirects() TO em_reader,em_demo_reader;
CREATE VIEW api.entity_redirect AS SELECT * FROM api.read_entity_redirects();
GRANT SELECT ON api.entity_redirect TO em_reader,em_demo_reader;
CREATE OR REPLACE VIEW api.entity WITH (security_barrier=true) AS
SELECT e.* FROM core.visible_entity e WHERE NOT EXISTS (SELECT FROM core.active_merge m WHERE (m.dataset::text,m.origin)=(e.dataset,e.id));
CREATE VIEW core.entity_member AS
SELECT e.dataset,e.id,e.id AS canonical_id FROM api.entity e
UNION ALL SELECT dataset,origin,survivor FROM api.entity_redirect;

CREATE OR REPLACE VIEW api.relationship WITH (security_barrier=true) AS
WITH endpoints AS MATERIALIZED (SELECT dataset,id,canonical_id FROM core.entity_member),
     sources AS MATERIALIZED (SELECT dataset,id FROM api.source)
, eligible AS (SELECT a.dataset::text,a.id,a.claim_key,a.revision,payer.canonical_id AS subject,a.predicate,payee.canonical_id AS object,
       a.classification::text,a.statement,a.attribution,a.limitations,
       a.effective_from,a.effective_to,a.methodology,a.source_id,a.locator,
       EXISTS (SELECT FROM core.citation c JOIN sources cs ON cs.id=c.source_id
           WHERE (c.dataset,c.assertion_id)=(a.dataset,a.id) AND c.stance='challenges'
             AND cs.dataset=c.dataset::text) AS challenged,api.period_label(a.effective_from,a.partial_from) AS effective_start_period,
       api.period_label(a.effective_to,a.partial_to) AS effective_end_period,
       review.rule_name AS review_rule,review.rule_version,review.decided_at AS review_time,rule.basis AS review_rule_basis
FROM core.assertion a
JOIN endpoints payer ON (payer.dataset,payer.id)=(a.dataset::text,a.subject)
JOIN endpoints payee ON (payee.dataset,payee.id)=(a.dataset::text,a.object)
JOIN core.latest_assertion_review review ON (review.dataset,review.assertion_id)=(a.dataset,a.id)
LEFT JOIN core.review_rule rule ON (rule.name,rule.version)=(review.rule_name,review.rule_version)
WHERE (a.dataset,a.id) NOT IN (SELECT dataset,id FROM core.suppressed_assertion)
AND (a.dataset,a.id) NOT IN (SELECT c.dataset,c.assertion_id FROM core.citation c
    JOIN core.hidden_source hidden ON (hidden.dataset,hidden.id)=(c.dataset,c.source_id))
AND review.decision='accept' AND a.predicate NOT IN ('pursues','beneficiary_of','benefits_from','potentially_benefits_from','has_beneficiary','causes','caused_by','contributes_to_outcome') AND NOT EXISTS(SELECT FROM core.assertion later WHERE
    (later.dataset,later.claim_key)=(a.dataset,a.claim_key) AND later.revision>a.revision)
AND (a.dataset::text,a.source_id) IN (SELECT dataset,id FROM sources))
SELECT e.dataset,e.id,e.claim_key,e.revision,e.subject,e.predicate,e.object,e.classification,e.statement,e.attribution,e.limitations,
       e.effective_from,e.effective_to,e.methodology,e.source_id,e.locator,e.challenged,e.effective_start_period,e.effective_end_period,
       api.period_precision(e.effective_start_period) AS effective_start_precision,
       api.period_precision(e.effective_end_period) AS effective_end_precision,
       coalesce(e.effective_start_period,e.effective_end_period,t.booking_period) AS filter_start_period,
       coalesce(e.effective_end_period,e.effective_start_period,t.booking_period) AS filter_end_period,
       e.review_rule,e.rule_version AS review_rule_version,e.review_time,e.review_rule_basis
FROM eligible e LEFT JOIN core.current_transfer_period t
    ON (t.dataset::text,t.assertion_id)=(e.dataset,e.id) AND NOT e.challenged;

CREATE OR REPLACE VIEW api.entity_attribute WITH (security_barrier=true) AS
WITH admitted AS MATERIALIZED (SELECT dataset,id,canonical_id FROM core.entity_member), documents AS MATERIALIZED (SELECT dataset,id FROM api.source)
SELECT a.dataset::text,core.attribute_reference(a.entity_id,a.attribute,a.series,a.source_id,a.locator) AS id,e.canonical_id AS entity_id,a.attribute,a.series,a.revision,a.value,a.source_id,a.locator,
    a.classification::text,a.methodology,a.recorded_at,(a.position=1 AND (a.attribute NOT IN ('name','type') OR e.canonical_id=e.id)) AS is_current
FROM core.ranked_attributes a JOIN admitted e ON (e.dataset,e.id)=(a.dataset::text,a.entity_id)
JOIN documents d ON (d.dataset,d.id)=(a.dataset::text,a.source_id)
JOIN core.source_record s ON (s.dataset,s.id)=(a.dataset,a.source_id)
JOIN core.admitted_terms t ON t.terms_key=s.terms_key
WHERE a.reviewed AND (a.attribute IN ('name','type','registration_detail') OR
  ((t.policy->'display_attributes') ? a.attribute AND (a.attribute<>'stated_mission' OR EXISTS(
    SELECT FROM api.objective_source_entry o WHERE (o.entity_id,o.source_id,o.quotation)=(a.entity_id,a.source_id,a.value)))));

CREATE OR REPLACE VIEW api.entity_source WITH (security_barrier=true) AS
WITH endpoints AS MATERIALIZED (SELECT dataset,id,canonical_id FROM core.entity_member),
     sources AS MATERIALIZED (SELECT dataset,id FROM api.source)
SELECT DISTINCT x.dataset::text,e.canonical_id AS entity_id,x.source_id FROM core.entity_source x
JOIN endpoints e ON (e.dataset,e.id)=(x.dataset::text,x.entity_id)
WHERE (x.dataset::text,x.source_id) IN (SELECT dataset,id FROM sources);

CREATE OR REPLACE VIEW api.entity_identifier WITH (security_barrier=true) AS
SELECT DISTINCT ON (x.dataset,m.canonical_id,x.namespace,x.identifier)
       link.dataset,m.canonical_id AS entity_id,x.namespace,x.identifier,s.id AS source_id
FROM core.external_id x JOIN core.entity_member m ON (m.dataset,m.id)=(x.dataset::text,x.entity_id)
JOIN api.entity_source link ON (link.dataset,link.entity_id)=(x.dataset::text,m.canonical_id)
JOIN api.source s ON (s.dataset,s.id)=(link.dataset,link.source_id)
JOIN api.filing_field f ON f.source_id=s.id AND f.value=x.identifier
WHERE (x.namespace='FEC committee ID' AND s.publisher='Federal Election Commission'
       AND f.field='CMTE_ID' AND x.identifier ~ '^C[0-9]{8}$')
   OR (x.namespace='IRS EIN' AND s.publisher='Internal Revenue Service'
       AND f.field='EIN' AND x.identifier ~ '^[0-9]{9}$')
ORDER BY x.dataset,m.canonical_id,x.namespace,x.identifier,s.retrieved_at DESC,s.version DESC,s.id;

CREATE OR REPLACE VIEW api.objective_source_entry WITH (security_barrier=true) AS
WITH permitted AS MATERIALIZED (
    SELECT v.dataset,v.id AS source_id,s.original,t.policy->'objective_fields' AS fields
    FROM api.source v JOIN core.source_record s ON (s.dataset::text,s.id)=(v.dataset,v.id)
    JOIN core.admitted_terms t ON t.terms_key=s.terms_key
    WHERE jsonb_typeof(t.policy->'objective_fields')='object' AND s.source_kind='primary'
), entries AS (
    SELECT p.*,e.canonical_id AS entity_id,j.entry,j.ordinal
    FROM permitted p CROSS JOIN LATERAL jsonb_array_elements(
        CASE WHEN jsonb_typeof(p.original->(p.fields->>'entries'))='array'
             THEN p.original->(p.fields->>'entries') ELSE '[]'::jsonb END
    ) WITH ORDINALITY j(entry,ordinal)
    JOIN core.entity_member e ON e.dataset=p.dataset AND j.entry->>(p.fields->>'subject')=e.id::text
), extracted AS (
    SELECT dataset,entity_id,source_id,ordinal,
        (fields->>'entries')||'['||(ordinal-1)::text||']' AS locator,
        CASE WHEN jsonb_typeof(entry->(fields->>'quote'))='string' THEN entry->>(fields->>'quote') END AS quotation,
        CASE WHEN jsonb_typeof(entry->(fields->>'code'))='string' THEN entry->>(fields->>'code') END AS code,
        CASE WHEN jsonb_typeof(entry->(fields->>'label'))='string' THEN entry->>(fields->>'label') END AS label,
        CASE WHEN jsonb_typeof(entry->(fields->>'definition'))='string' THEN entry->>(fields->>'definition') END AS definition,
        entry->>(fields->>'status')=fields->>'undisclosed_value' AS undisclosed
    FROM entries
)
SELECT dataset,entity_id,source_id,ordinal,locator,
       CASE WHEN quotation IS NOT NULL THEN 'quotation' WHEN code IS NOT NULL THEN 'code' ELSE 'not_disclosed' END AS form,
       quotation,code,label,definition
FROM extracted x WHERE EXISTS (SELECT FROM core.latest_entry_review r
    WHERE (r.dataset::text,r.source_id,r.entry_kind,r.entry_locator)=(x.dataset,x.source_id,'objective',x.locator) AND r.decision='accept') AND (
    (nullif(btrim(quotation),'') IS NOT NULL AND code IS NULL AND label IS NULL AND definition IS NULL AND undisclosed IS NOT TRUE)
 OR (quotation IS NULL AND nullif(btrim(code),'') IS NOT NULL AND nullif(btrim(label),'') IS NOT NULL
       AND nullif(btrim(definition),'') IS NOT NULL AND undisclosed IS NOT TRUE)
 OR (quotation IS NULL AND code IS NULL AND label IS NULL AND definition IS NULL AND undisclosed IS TRUE));

CREATE OR REPLACE VIEW api.recorded_outcome WITH (security_barrier=true) AS
WITH valid AS (
    SELECT s.*,CASE WHEN value->>'occurred_on' ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
        AND pg_input_is_valid(value->>'occurred_on','date') THEN (value->>'occurred_on')::date END AS occurred_on
    FROM core.civic_source_entries s
    WHERE rule='event' AND source_kind='primary' AND (fields->'publishers') ? publisher
        AND jsonb_typeof(value->'subject_ids')='array' AND jsonb_typeof(value->'description')='string'
        AND nullif(btrim(value->>'description'),'') IS NOT NULL
)
SELECT DISTINCT s.dataset,e.canonical_id AS entity_id,s.source_id,s.ordinal,s.locator,s.is_current,s.occurred_on,
       t.name AS event_type,s.value->>'description' AS description,s.publisher,s.source_kind,s.value->>'occurred_on' AS event_period,
       api.period_precision(s.value->>'occurred_on') AS event_precision
FROM valid s JOIN core.outcome_event_type t ON t.name=s.value->>'event_type'
JOIN core.entity_member e ON e.dataset=s.dataset AND (s.value->'subject_ids') ? e.id::text
WHERE left(s.value->>'occurred_on',4)<>'0000' AND api.period_precision(s.value->>'occurred_on')<>'unknown';

CREATE OR REPLACE VIEW api.beneficiary_statement WITH (security_barrier=true) AS
SELECT s.dataset,s.source_id,s.ordinal,s.locator,s.is_current,s.publisher,s.source_kind,
       CASE WHEN s.source_kind='primary' THEN 'documented' ELSE 'reported' END AS classification,
       b.id AS beneficiary_id,b.name AS beneficiary_name,f.id AS from_id,f.name AS from_name,
       s.value->>'relationship' AS predicate,s.value->>'statement' AS statement
FROM core.civic_source_entries s JOIN core.entity_member bm ON bm.dataset=s.dataset AND bm.id::text=s.value->>'beneficiary_id'
JOIN api.entity b ON (b.dataset,b.id)=(bm.dataset,bm.canonical_id)
JOIN core.entity_member fm ON fm.dataset=s.dataset AND fm.id::text=s.value->>'from_id'
JOIN api.entity f ON (f.dataset,f.id)=(fm.dataset,fm.canonical_id)
WHERE rule='beneficiary' AND s.value->>'relationship' IN ('beneficiary_of','potentially_benefits_from')
  AND jsonb_typeof(s.value->'statement')='string' AND nullif(btrim(s.value->>'statement'),'') IS NOT NULL;
