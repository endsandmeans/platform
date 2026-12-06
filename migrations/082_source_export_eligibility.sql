-- Determine the excluded filing keys once across the reader population.
-- A reviewed shared document keeps the existing synthetic exception.
CREATE OR REPLACE VIEW api.source WITH (security_barrier=true) AS
SELECT s.dataset::text,s.id,s.publisher,s.source_key,s.version,s.original_url,s.retrieved_at,
       s.published_on,s.filed_on,t.policy->>'license_name' AS license,s.source_kind,s.extraction,s.transformation,s.checksum_sha256,
       CASE WHEN s.dataset='public_record' AND s.publisher='Federal Election Commission'
                 AND s.original->>'SCHEDULE_B_SUB_ID' ~ '^[0-9]{1,20}$'
         THEN 'https://api.open.fec.gov/v1/schedules/schedule_b/'||(s.original->>'SCHEDULE_B_SUB_ID')||'/?api_key=DEMO_KEY' END publisher_item_url,
       t.terms_key,t.policy->>'attribution' attribution,t.policy->>'terms_url' terms_url,
       (t.policy->>'allow_export')::boolean AND (t.policy->>'allow_redistribution')::boolean
       AND (s.dataset,s.id) NOT IN (
           SELECT d.dataset,d.source_id FROM core.person_documents d
           WHERE d.source_id IS NOT NULL AND NOT EXISTS (
               SELECT FROM core.synthetic_shared_document reviewed
               WHERE (reviewed.dataset,reviewed.source_id)=(d.dataset,d.source_id))) AS export_allowed,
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
