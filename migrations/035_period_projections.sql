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
WHERE s.record_cleared AND (t.policy->>'allow_display')::boolean AND s.dataset=CASE
    WHEN pg_has_role(current_user,'em_demo_reader','member') THEN 'synthetic'::core.dataset
    ELSE 'public_record'::core.dataset END;

CREATE VIEW core.current_transfer_period AS
SELECT t.dataset,t.assertion_id,api.period_label(t.booked_on,t.booked_period) AS booking_period
FROM core.transfer t WHERE NOT EXISTS (SELECT FROM core.transfer later
    WHERE (later.dataset,later.namespace,later.transaction_key)=(t.dataset,t.namespace,t.transaction_key)
      AND later.version>t.version);

CREATE OR REPLACE VIEW api.relationship WITH (security_barrier=true) AS
WITH endpoints AS MATERIALIZED (SELECT dataset,id FROM api.entity),
     sources AS MATERIALIZED (SELECT dataset,id FROM api.source)
, eligible AS (SELECT a.dataset::text,a.id,a.claim_key,a.revision,a.subject,a.predicate,a.object,
       a.classification::text,a.statement,a.attribution,a.limitations,
       a.effective_from,a.effective_to,a.methodology,a.source_id,a.locator,
       EXISTS (SELECT FROM core.citation c JOIN sources cs ON cs.id=c.source_id
           WHERE (c.dataset,c.assertion_id)=(a.dataset,a.id) AND c.stance='challenges'
             AND cs.dataset=c.dataset::text) AS challenged,api.period_label(a.effective_from,a.partial_from) AS effective_start_period,
       api.period_label(a.effective_to,a.partial_to) AS effective_end_period
FROM core.assertion a
WHERE a.reviewed AND a.predicate NOT IN ('pursues','beneficiary_of','benefits_from','potentially_benefits_from','has_beneficiary','causes','caused_by','contributes_to_outcome') AND NOT EXISTS(SELECT FROM core.assertion later WHERE
    (later.dataset,later.claim_key)=(a.dataset,a.claim_key) AND later.revision>a.revision)
AND (a.dataset::text,a.subject) IN (SELECT dataset,id FROM endpoints)
AND (a.dataset::text,a.object) IN (SELECT dataset,id FROM endpoints)
AND (a.dataset::text,a.source_id) IN (SELECT dataset,id FROM sources))
SELECT e.*,api.period_precision(e.effective_start_period) AS effective_start_precision,
       api.period_precision(e.effective_end_period) AS effective_end_precision,
       coalesce(e.effective_start_period,e.effective_end_period,t.booking_period) AS filter_start_period,
       coalesce(e.effective_end_period,e.effective_start_period,t.booking_period) AS filter_end_period
FROM eligible e LEFT JOIN core.current_transfer_period t
    ON (t.dataset::text,t.assertion_id)=(e.dataset,e.id) AND NOT e.challenged;

CREATE OR REPLACE VIEW api.transfer WITH (security_barrier=true) AS
SELECT r.dataset, r.id AS assertion_id, r.subject AS payer, r.object AS payee,
       t.namespace, t.transaction_key, t.version, t.amount, t.currency, t.category, t.booked_on,
       api.period_label(t.booked_on,t.booked_period) AS booking_period,
       api.period_precision(api.period_label(t.booked_on,t.booked_period)) AS booking_period_precision
FROM core.transfer t JOIN api.relationship r ON (r.dataset,r.id)=(t.dataset::text,t.assertion_id)
WHERE NOT r.challenged AND NOT EXISTS (
    SELECT FROM core.transfer later
    WHERE (later.dataset,later.namespace,later.transaction_key)=(t.dataset,t.namespace,t.transaction_key)
      AND later.version > t.version
);

CREATE OR REPLACE VIEW api.geographic_reference WITH (security_barrier=true) AS
SELECT v.dataset::text,p.id AS place_id,v.id AS version_id,p.code_scheme,p.code,v.name,v.place_type,v.parent_id,
       v.valid_from,v.valid_to,v.reference_url,v.locator,v.verified,v.terms_key,
       t.policy->>'terms_url' AS terms_url,
       api.period_label(v.valid_from,v.partial_from) AS valid_from_period,
       api.period_precision(api.period_label(v.valid_from,v.partial_from)) AS valid_from_period_precision,
       api.period_label(v.valid_to,v.partial_to) AS valid_to_period,
       api.period_precision(api.period_label(v.valid_to,v.partial_to)) AS valid_to_period_precision
FROM core.geographic_version v JOIN core.geographic_place p ON (p.dataset,p.id)=(v.dataset,v.place_id)
JOIN core.admitted_terms t ON t.terms_key=v.terms_key
WHERE (t.policy->>'allow_display')::boolean AND v.dataset=CASE WHEN pg_has_role(current_user,'em_demo_reader','member')
    THEN 'synthetic'::core.dataset ELSE 'public_record'::core.dataset END;

CREATE OR REPLACE VIEW api.recorded_outcome WITH (security_barrier=true) AS
WITH valid AS (
    SELECT s.*,CASE WHEN value->>'occurred_on' ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
        AND pg_input_is_valid(value->>'occurred_on','date') THEN (value->>'occurred_on')::date END AS occurred_on
    FROM core.civic_source_entries s
    WHERE rule='event' AND source_kind='primary' AND (fields->'publishers') ? publisher
        AND jsonb_typeof(value->'subject_ids')='array' AND jsonb_typeof(value->'description')='string'
        AND nullif(btrim(value->>'description'),'') IS NOT NULL
)
SELECT s.dataset,e.id AS entity_id,s.source_id,s.ordinal,s.locator,s.is_current,s.occurred_on,
       t.name AS event_type,s.value->>'description' AS description,s.publisher,s.source_kind,s.value->>'occurred_on' AS event_period,
       api.period_precision(s.value->>'occurred_on') AS event_precision
FROM valid s JOIN core.outcome_event_type t ON t.name=s.value->>'event_type'
JOIN api.entity e ON e.dataset=s.dataset AND (s.value->'subject_ids') ? e.id::text
WHERE left(s.value->>'occurred_on',4)<>'0000' AND api.period_precision(s.value->>'occurred_on')<>'unknown';
