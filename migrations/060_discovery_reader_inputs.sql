-- Additive v1 inputs. Both derive exclusively from existing reader-visible records.
CREATE VIEW api.default_anchor_ranking WITH (security_barrier=true) AS
SELECT m.metric,b.anchor_id,count(*)::integer AS score,bool_or(u.id IS NOT NULL) AS unreconciled
FROM (VALUES ('documented_links'::text),('documented_transfers'::text)) m(metric)
CROSS JOIN LATERAL api.anchor_metric_records(NULL,NULL,NULL,NULL,NULL,m.metric) b
LEFT JOIN api.unreconciled_assertion u ON u.id=b.assertion_id
GROUP BY m.metric,b.anchor_id;

CREATE VIEW api.relationship_search_entry WITH (security_barrier=true) AS
SELECT r.id,r.source_id,r.statement,r.classification,r.predicate,r.filter_start_period,r.filter_end_period,
       lower(r.statement||' '||r.predicate) AS search_text,t.namespace,t.transaction_key,
       lower(t.transaction_key) AS transaction_match
FROM api.relationship r LEFT JOIN api.transfer t ON t.assertion_id=r.id AND t.dataset=r.dataset;

GRANT SELECT ON api.default_anchor_ranking,api.relationship_search_entry TO em_reader,em_demo_reader;
