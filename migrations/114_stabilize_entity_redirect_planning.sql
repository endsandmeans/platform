-- The lookup caches its recursive plan within a reader session. Keep merge
-- joins available when a caller plans its own work with merge joins disabled.
ALTER FUNCTION api.read_entity_redirects() SET enable_mergejoin TO on;
