-- The entity projection already depends on the declaration's source. Keep that
-- internal dependency when exposing declarations only for currently visible campaigns.
ALTER VIEW api.campaign_declaration RENAME TO permitted_campaign_declaration;
ALTER VIEW api.permitted_campaign_declaration SET SCHEMA core;
REVOKE SELECT ON core.permitted_campaign_declaration FROM em_reader,em_demo_reader;
CREATE OR REPLACE VIEW core.permitted_campaign_declaration WITH (security_barrier=true) AS
SELECT d.dataset::text,d.entity_id,d.source_id,d.locator,d.declaration FROM core.campaign_declaration d
JOIN api.source s ON (d.dataset::text,d.source_id)=(s.dataset,s.id)
WHERE s.source_kind='primary';
CREATE VIEW api.campaign_declaration WITH (security_barrier=true) AS
SELECT d.* FROM core.permitted_campaign_declaration d
JOIN api.entity e ON (e.dataset,e.id)=(d.dataset,d.entity_id)
WHERE e.kind='campaign';
GRANT SELECT ON api.campaign_declaration TO em_reader,em_demo_reader;
