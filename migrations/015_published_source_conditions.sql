-- Only rights attached to a source the reader may open are projected.
CREATE VIEW api.source_conditions WITH (security_barrier=true) AS
SELECT s.id source_id,t.policy->>'scope' source_scope,
       t.policy->>'personal_data' personal_data,t.policy->>'commercial_use' commercial_use,
       (t.policy->>'allow_redistribution')::boolean redistribution_allowed,
       s.export_allowed,s.attribution,s.terms_url
FROM api.source s JOIN core.admitted_terms t ON t.terms_key=s.terms_key;
GRANT SELECT ON api.source_conditions TO em_reader,em_demo_reader;
