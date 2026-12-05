"""Build indexed copies of v1 publications in a disposable database only."""

import re
import time
from pathlib import Path

from psycopg import sql

from scripts.db import writer

HERE = Path(__file__).parent
# Dependency order. Unique keys also check the reference view's cardinality.
VIEWS = {
    "source": ("id",),
    "entity": ("id",),
    "entity_redirect": ("origin",),
    "relationship": ("id", "subject,id", "object,id", "source_id", "predicate"),
    "transfer": ("assertion_id", "payer,assertion_id", "payee,assertion_id", "transaction_key"),
    "edge_record": ("id", "subject,id", "object,id"),
    "filing_field": ("source_id,field",),
    "stated_objective": ("entity_id,source_id,ordinal",),
    "default_anchor_ranking": ("metric,anchor_id",),
    "relationship_search_entry": ("id",),
    "data_version": ("dataset",),
}


def disposable(db):
    if not re.fullmatch(r"em_(volume|test)_[0-9a-f]{32}", db):
        raise ValueError("The projection prototype requires a disposable test or volume database")


def storage(db):
    disposable(db)
    with writer(db) as conn:
        return conn.execute("""
            SELECT sum(pg_table_size(relid)),sum(pg_indexes_size(relid))
            FROM pg_stat_user_tables WHERE schemaname='publication'
        """).fetchone()


def lock_inputs(conn):
    tables = [name for (name,) in conn.execute("""
        SELECT tablename FROM pg_tables WHERE schemaname='core' ORDER BY tablename
    """)]
    relations = sql.SQL(", ").join(sql.Identifier("core", name) for name in tables)
    conn.execute(sql.SQL("LOCK TABLE {} IN SHARE MODE").format(relations))
    return tables


def install(db):
    disposable(db)
    with writer(db) as conn:
        tables = lock_inputs(conn)
        conn.execute((HERE / "state.sql").read_text())
        for table in tables:
            conn.execute(sql.SQL("""
                CREATE TRIGGER invalidate_publication_projection
                AFTER INSERT OR UPDATE OR DELETE OR TRUNCATE ON {}
                FOR EACH STATEMENT EXECUTE FUNCTION publication.invalidate()
            """).format(sql.Identifier("core", table)))
        for name, keys in VIEWS.items():
            install_view(conn, name, keys)
        conn.execute("""
            CREATE INDEX ON publication.default_anchor_ranking (metric,score DESC,anchor_id)
        """)
        conn.execute((HERE / "relationship.sql").read_text())
        install_documentation(conn)


def install_view(conn, name, keys):
    api = sql.Identifier("api", name)
    baseline = sql.Identifier("publication", "live_" + name)
    cache = sql.Identifier("publication", name)
    read_live = sql.Identifier("publication", "read_live_" + name)
    definition, = conn.execute("SELECT pg_get_viewdef(%s::regclass)", ("api." + name,)).fetchone()
    conn.execute(sql.SQL("CREATE VIEW {} WITH (security_barrier=true) AS ").format(baseline) + sql.SQL(definition))
    conn.execute(sql.SQL("GRANT SELECT ON {} TO em_demo_reader, em_reader").format(baseline))
    conn.execute(sql.SQL("CREATE TABLE {} AS SELECT * FROM {} WITH NO DATA").format(cache, api))
    for idx, key in enumerate(keys):
        columns = sql.SQL(",").join(map(sql.Identifier, key.split(",")))
        unique = sql.SQL("UNIQUE") if idx == 0 and name != "stated_objective" else sql.SQL("")
        conn.execute(sql.SQL("CREATE {} INDEX ON {} ({})").format(unique, cache, columns))
    conn.execute("INSERT INTO publication.state(name) VALUES (%s)", (name,))
    # Hide the live plan behind a non-inlined function. Otherwise the
    # planner recursively expands both plans even when the copy is ready.
    conn.execute(sql.SQL("""
        CREATE FUNCTION {}() RETURNS SETOF {} LANGUAGE plpgsql STABLE
        SET search_path=pg_catalog AS $body$ BEGIN RETURN QUERY SELECT * FROM {}; END $body$
    """).format(read_live, baseline, baseline))
    conn.execute(sql.SQL("GRANT EXECUTE ON FUNCTION {}() TO em_demo_reader,em_reader").format(read_live))
    conn.execute(sql.SQL("""
        CREATE OR REPLACE VIEW {} WITH (security_barrier=true) AS
            SELECT * FROM {} WHERE (SELECT publication.can_read({}))
            UNION ALL SELECT * FROM {}() WHERE NOT (SELECT publication.can_read({}))
    """).format(api, cache, sql.Literal(name), read_live, sql.Literal(name)))


def install_documentation(conn):
    original, = conn.execute("SELECT pg_get_viewdef('api.relationship_documentation'::regclass)").fetchone()
    conn.execute(sql.SQL("CREATE VIEW publication.live_documentation WITH (security_barrier=true) AS ") + sql.SQL(original))
    conn.execute((HERE / "documentation.sql").read_text())


def refresh(db, *, conn=None):
    disposable(db)
    if conn is None:
        with writer(db) as transaction:
            return refresh(db, conn=transaction)
    if conn.execute("SELECT current_database()").fetchone()[0] != db:
        raise ValueError("Refresh connection does not match its disposable database")
    lock_inputs(conn)
    conn.execute("SET LOCAL work_mem='96MB'")
    conn.execute("UPDATE publication.state SET ready=false")
    for name in VIEWS:
        refresh_view(conn, name)


def refresh_view(conn, name):
    start = time.monotonic()
    source = "relationship_input" if name == "relationship" else "live_" + name
    # The bulk relationship query visits every assertion. Its eligibility
    # filters otherwise cause a one-row estimate and repeated full scans.
    conn.execute("SET LOCAL enable_nestloop=" + ("off" if name == "relationship" else "on"))
    # Evaluate the rules as the reader. Only the owner writes the private copy.
    conn.execute("SET LOCAL ROLE em_demo_reader")
    conn.execute(sql.SQL("CREATE TEMP TABLE projection_rows ON COMMIT DROP AS SELECT * FROM {}")
                 .format(sql.Identifier("publication", source)))
    conn.execute("RESET ROLE")
    cache = sql.Identifier("publication", name)
    conn.execute(sql.SQL("DELETE FROM {}").format(cache))
    count = conn.execute(sql.SQL("INSERT INTO {} SELECT * FROM pg_temp.projection_rows").format(cache)).rowcount
    conn.execute("DROP TABLE pg_temp.projection_rows")
    conn.execute(sql.SQL("ANALYZE {}").format(cache))
    conn.execute("UPDATE publication.state SET ready=true WHERE name=%s", (name,))
    print(f"Projected {name}: {count} rows in {time.monotonic()-start:.2f}s", flush=True)
