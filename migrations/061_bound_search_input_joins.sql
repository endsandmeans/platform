-- The live reader otherwise repeats the nested transfer eligibility plan for
-- individual claims. Evaluate each admitted population once before joining IDs.
CREATE OR REPLACE VIEW api.relationship_search_entry WITH (security_barrier=true) AS
WITH claims AS MATERIALIZED (
    SELECT dataset,id,source_id,statement,classification,predicate,filter_start_period,filter_end_period
    FROM api.relationship
), transfers AS MATERIALIZED (
    SELECT dataset,assertion_id,namespace,transaction_key FROM api.transfer
)
SELECT r.id,r.source_id,r.statement,r.classification,r.predicate,r.filter_start_period,r.filter_end_period,
       lower(r.statement||' '||r.predicate) AS search_text,t.namespace,t.transaction_key,
       lower(t.transaction_key) AS transaction_match
FROM claims r LEFT JOIN transfers t ON (t.dataset,t.assertion_id)=(r.dataset,r.id);
