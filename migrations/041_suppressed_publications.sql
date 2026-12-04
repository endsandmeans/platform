CREATE OR REPLACE VIEW api.source WITH (security_barrier=true) AS
SELECT s.dataset::text,s.id,s.publisher,s.source_key,s.version,s.original_url,s.retrieved_at,
       s.published_on,s.filed_on,t.policy->>'license_name' AS license,s.source_kind,s.extraction,s.transformation,s.checksum_sha256,
       CASE WHEN s.dataset='public_record' AND s.publisher='Federal Election Commission'
                 AND s.original->>'SCHEDULE_B_SUB_ID' ~ '^[0-9]{1,20}$'
         THEN 'https://api.open.fec.gov/v1/schedules/schedule_b/'||(s.original->>'SCHEDULE_B_SUB_ID')||'/?api_key=DEMO_KEY' END publisher_item_url,
       t.terms_key,t.policy->>'attribution' attribution,t.policy->>'terms_url' terms_url,
       (t.policy->>'allow_export')::boolean AND (t.policy->>'allow_redistribution')::boolean AS export_allowed,
       api.period_label(s.published_on,s.partial_publication) AS publication_period,
       api.period_precision(api.period_label(s.published_on,s.partial_publication)) AS publication_period_precision,
       api.period_label(s.filed_on,s.partial_filing) AS filing_period,
       api.period_precision(api.period_label(s.filed_on,s.partial_filing)) AS filing_period_precision,
       s.reporting_start::text AS reporting_start,
       api.period_precision(s.reporting_start::text) AS reporting_start_precision,
       s.reporting_end::text AS reporting_end,
       api.period_precision(s.reporting_end::text) AS reporting_end_precision,s.fiscal_year,s.calendar_year
FROM core.source_record s JOIN core.admitted_terms t USING(terms_key)
WHERE (s.dataset,s.id) NOT IN (SELECT dataset,id FROM core.hidden_source) AND s.record_cleared AND (t.policy->>'allow_display')::boolean AND s.dataset=CASE
    WHEN pg_has_role(current_user,'em_demo_reader','member') THEN 'synthetic'::core.dataset
    ELSE 'public_record'::core.dataset END;


CREATE OR REPLACE VIEW core.ranked_attributes AS
SELECT a.dataset,a.id,a.entity_id,a.attribute,a.series,a.revision,a.value,a.source_id,a.locator,a.classification,
    a.methodology,a.source_period,(coalesce(r.decision='accept',false) AND (a.dataset,a.id) NOT IN (SELECT dataset,id FROM core.suppressed_attribute)) AS reviewed,a.recorded_at,
    row_number() OVER(PARTITION BY a.dataset,a.entity_id,a.attribute,a.series
      ORDER BY a.source_period DESC,s.retrieved_at DESC,s.version DESC,a.revision DESC,a.id) AS position
FROM core.entity_attribute a JOIN core.source_record s ON (s.dataset,s.id)=(a.dataset,a.source_id)
LEFT JOIN core.latest_attribute_review r ON (r.dataset,r.attribute_id)=(a.dataset,a.id);


CREATE OR REPLACE VIEW api.entity WITH (security_barrier=true) AS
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

CREATE OR REPLACE VIEW api.relationship WITH (security_barrier=true) AS
WITH endpoints AS MATERIALIZED (SELECT dataset,id FROM api.entity),
     sources AS MATERIALIZED (SELECT dataset,id FROM api.source)
, eligible AS (SELECT a.dataset::text,a.id,a.claim_key,a.revision,a.subject,a.predicate,a.object,
       a.classification::text,a.statement,a.attribution,a.limitations,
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
SELECT e.dataset,e.id,e.claim_key,e.revision,e.subject,e.predicate,e.object,e.classification,e.statement,e.attribution,e.limitations,
       e.effective_from,e.effective_to,e.methodology,e.source_id,e.locator,e.challenged,e.effective_start_period,e.effective_end_period,
       api.period_precision(e.effective_start_period) AS effective_start_precision,
       api.period_precision(e.effective_end_period) AS effective_end_precision,
       coalesce(e.effective_start_period,e.effective_end_period,t.booking_period) AS filter_start_period,
       coalesce(e.effective_end_period,e.effective_start_period,t.booking_period) AS filter_end_period,
       e.review_rule,e.rule_version AS review_rule_version,e.review_time,e.review_rule_basis
FROM eligible e LEFT JOIN core.current_transfer_period t
    ON (t.dataset::text,t.assertion_id)=(e.dataset,e.id) AND NOT e.challenged;
