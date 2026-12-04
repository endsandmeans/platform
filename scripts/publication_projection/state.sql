CREATE SCHEMA publication;
REVOKE ALL ON SCHEMA publication FROM PUBLIC;
GRANT USAGE ON SCHEMA publication TO em_demo_reader, em_reader;

CREATE TABLE publication.state (name text PRIMARY KEY, ready boolean NOT NULL DEFAULT false);

-- Only readiness is shared. Reader roles have no grants on the indexed copies.
CREATE FUNCTION publication.ready(view_name text) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
    SELECT ready FROM publication.state WHERE name=view_name
$$;
REVOKE ALL ON FUNCTION publication.ready(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION publication.ready(text) TO em_demo_reader, em_reader;

CREATE FUNCTION publication.can_read(view_name text) RETURNS boolean
LANGUAGE sql STABLE SET search_path=pg_catalog AS $$
    SELECT pg_has_role(current_user,'em_demo_reader','member')
        AND NOT pg_has_role(current_user,'em_local_samples_reader','member')
        AND publication.ready(view_name)
$$;

GRANT EXECUTE ON FUNCTION publication.can_read(text) TO em_demo_reader, em_reader;

CREATE FUNCTION publication.invalidate() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
BEGIN
    UPDATE publication.state SET ready=false WHERE ready;
    RETURN NULL;
END $$;
