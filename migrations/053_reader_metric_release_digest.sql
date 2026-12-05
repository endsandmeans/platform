-- Reader views may digest the JSON argument they already hold. The helper reads no
-- tables and the core schema remains private.
GRANT EXECUTE ON FUNCTION core.document_content_digest(jsonb) TO em_reader,em_demo_reader;
