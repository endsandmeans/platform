-- Each transfer already passed relationship review, suppression and terms. Resolve
-- its immutable basis row by the admitted dataset and primary key.
CREATE OR REPLACE VIEW api.transfer_diagram_entry WITH (security_barrier=true) AS
SELECT t.dataset,t.assertion_id,t.category,r.source_id,r.locator,
       line.value->>(fields.map->>'label') AS category_label,
       line.value->>(fields.map->>'purpose') AS quoted_purpose,
       CASE WHEN line.value->>(fields.map->>'indicator') IN ('support','oppose')
            THEN line.value->>(fields.map->>'indicator') END AS indicator,
       coalesce(line.value->>(fields.map->>'payer_status')='not_disclosed',false) AS undisclosed_payer
FROM api.transfer t JOIN core.assertion r ON (r.dataset,r.id)=(t.dataset::core.dataset,t.assertion_id)
JOIN core.source_record s ON (s.dataset,s.id)=(r.dataset,r.source_id)
JOIN core.admitted_terms terms ON terms.terms_key=s.terms_key
CROSS JOIN LATERAL (SELECT terms.policy->'diagram_fields' AS map) fields
CROSS JOIN LATERAL (SELECT s.original->(fields.map->>'lines')->t.transaction_key AS value) line
WHERE s.source_kind='primary';
