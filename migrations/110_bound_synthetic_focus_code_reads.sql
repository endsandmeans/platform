-- A published assignment requires a registration record in the same dataset.
-- Use an empty candidate set to avoid expanding the admitted attribute view.
CREATE FUNCTION api.synthetic_focus_code_assignments()
RETURNS TABLE(entity_id uuid,code text,attribute_id uuid,source_id uuid)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $focus$
BEGIN
    IF NOT pg_has_role(CASE current_setting('role') WHEN 'none' THEN session_user
        ELSE current_setting('role') END,'em_demo_reader','member')
        OR NOT EXISTS (SELECT FROM core.entity_attribute a
            WHERE a.dataset='synthetic' AND a.attribute='registration_detail' AND a.series='ntee_code') THEN
        RETURN;
    END IF;

    RETURN QUERY
    SELECT a.entity_id,a.value,a.id,a.source_id
    FROM api.entity_attribute a
    WHERE a.dataset='synthetic' AND a.attribute='registration_detail' AND a.series='ntee_code'
      AND a.is_current AND a.classification='documented';
END
$focus$;
ALTER FUNCTION api.synthetic_focus_code_assignments() OWNER TO em_funding_lookup;
REVOKE ALL ON FUNCTION api.synthetic_focus_code_assignments() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION api.synthetic_focus_code_assignments() TO em_reader,em_demo_reader;
