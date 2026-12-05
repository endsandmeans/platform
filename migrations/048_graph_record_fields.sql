-- The graph uses structured fields only. Read eligible amounts by their claim ID without
-- joining the published relationship a second time through the transfer view.
CREATE VIEW api.edge_record WITH (security_barrier=true) AS
WITH identities AS MATERIALIZED (SELECT * FROM api.entity)
SELECT r.dataset,r.id,r.subject,r.object,a.name AS src,b.name AS dst,
    a.name_source_id AS src_source_id,a.name_classification AS src_classification,a.name_attribute_id AS src_attribute_id,
    b.name_source_id AS dst_source_id,b.name_classification AS dst_classification,b.name_attribute_id AS dst_attribute_id,
    r.predicate,r.source_id,r.id AS assertion_id,r.classification,r.challenged,t.amount::text,t.currency,
    r.filter_start_period,r.filter_end_period
FROM api.relationship r JOIN identities a ON (a.dataset,a.id)=(r.dataset,r.subject)
JOIN identities b ON (b.dataset,b.id)=(r.dataset,r.object)
LEFT JOIN core.current_transfer_fields t ON (t.dataset::text,t.assertion_id)=(r.dataset,r.id) AND NOT r.challenged;
GRANT SELECT ON api.edge_record TO em_reader,em_demo_reader;
