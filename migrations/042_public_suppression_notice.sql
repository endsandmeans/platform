-- Notices contain no subject, explanation, reviewer, reason or original value.
CREATE VIEW api.suppression_notice WITH (security_barrier=true) AS
WITH scope AS MATERIALIZED (
    SELECT s.dataset,s.id FROM core.source_record s JOIN core.admitted_terms t USING(terms_key)
    WHERE s.record_cleared AND (t.policy->>'allow_display')::boolean AND s.dataset=CASE
        WHEN pg_has_role(current_user,'em_demo_reader','member') THEN 'synthetic'::core.dataset ELSE 'public_record'::core.dataset END
), targets AS (
    SELECT 'source' AS target_kind,d.id AS target_id,'record' AS notice,s.dataset,s.id AS source_id
    FROM core.suppressed_source d JOIN core.source_record s USING(dataset,id) WHERE d.show_notice
    UNION ALL SELECT 'assertion',a.id,'record',a.dataset,a.source_id FROM core.suppressed_assertion d
    JOIN core.assertion a USING(dataset,id) JOIN core.latest_assertion_review r ON (r.dataset,r.assertion_id)=(a.dataset,a.id)
    WHERE d.show_notice AND r.decision='accept'
    UNION ALL SELECT 'entity',e.id,'record',x.dataset,x.source_id FROM core.active_suppression d
    JOIN core.entity e ON (e.dataset,e.id)=(d.dataset,d.target_id)
    JOIN core.entity_source x ON (x.dataset,x.entity_id)=(e.dataset,e.id) WHERE d.kind='entity' AND d.show_notice AND e.publishable
    UNION ALL SELECT 'entity',a.entity_id,'attribute',a.dataset,a.source_id FROM core.suppressed_attribute a WHERE a.show_notice
    UNION ALL SELECT 'source',a.source_id,'attribute',a.dataset,a.source_id FROM core.suppressed_attribute a WHERE a.show_notice
)
SELECT t.target_kind,t.target_id,t.notice FROM targets t LEFT JOIN scope s ON (s.dataset,s.id)=(t.dataset,t.source_id)
GROUP BY t.dataset,t.target_kind,t.target_id,t.notice HAVING bool_and(s.id IS NOT NULL);
GRANT SELECT ON api.suppression_notice TO em_reader,em_demo_reader;
