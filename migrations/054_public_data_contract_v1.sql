-- Existing consumers retain the original namespace for the lifetime of v1.
COMMENT ON SCHEMA api IS 'Ends & Means public data contract version 1';
CREATE VIEW api.contract_version AS SELECT 1::integer AS major_version;
GRANT SELECT ON api.contract_version TO em_reader, em_demo_reader;
