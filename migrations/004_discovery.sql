CREATE VIEW api.alias WITH (security_barrier=true) AS
SELECT e.dataset,e.id AS entity_id,a.name FROM api.entity e JOIN core.alias a
  ON (e.dataset,e.id)=(a.dataset::text,a.entity_id);
GRANT SELECT ON api.alias TO em_reader, em_demo_reader;
