-- A filed indicator is a possible input to the chain method. Only the
-- canonical mechanism query decides whether a reviewed chain qualifies.
-- Start with the registered publisher field before expanding transfers.
CREATE VIEW api.watch_expenditure_source WITH (security_barrier=true) AS
WITH candidates AS MATERIALIZED (
 SELECT s.id FROM core.source_record s JOIN core.admitted_terms t USING(terms_key)
 WHERE s.dataset='synthetic' AND s.source_kind='primary'
 AND EXISTS (
   SELECT FROM jsonb_each(CASE WHEN jsonb_typeof(s.original->(t.policy#>>'{diagram_fields,lines}'))='object'
     THEN s.original->(t.policy#>>'{diagram_fields,lines}') ELSE '{}'::jsonb END) item
   WHERE item.value->>(t.policy#>>'{diagram_fields,indicator}') IN ('support','oppose')
 )
)
SELECT a.id AS source_id FROM api.source a WHERE a.dataset='synthetic' AND a.export_allowed
 AND EXISTS(SELECT FROM candidates) AND a.id IN (SELECT id FROM candidates);
GRANT SELECT ON api.watch_expenditure_source TO em_reader,em_demo_reader;
