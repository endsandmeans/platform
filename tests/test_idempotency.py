"""Compare authored ingestion replays without retaining stored field values."""

import unittest
from uuid import uuid4

from psycopg import sql

from scripts.db import load_demo, migrate, psql, start, writer


def ingestion_state(db):
    """Capture every core table and each reader's exact totals for a test fixture."""
    with writer(db) as connection:
        connection.execute("SET TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY")
        tables = connection.execute("SELECT tablename FROM pg_tables WHERE schemaname='core' ORDER BY tablename").fetchall()
        state = {}
        for (table,) in tables:
            state[table] = connection.execute(sql.SQL("""
                SELECT count(*), core.document_content_digest(jsonb_agg(to_jsonb(r) ORDER BY to_jsonb(r)::text COLLATE "C"))
                FROM {} r
            """).format(sql.Identifier("core", table))).fetchone()
        for role in ("em_demo_reader", "em_local_samples_reader"):
            connection.execute(sql.SQL("SET LOCAL ROLE {}").format(sql.Identifier(role)))
            state[role] = connection.execute("SELECT currency,count(*),sum(amount) FROM api.transfer GROUP BY currency ORDER BY currency").fetchall()
            connection.execute("RESET ROLE")
        return state


class FixtureIdempotency(unittest.TestCase):
    def test_demo_reload_preserves_core_rows_and_current_totals(self):
        start()
        db = "em_test_" + uuid4().hex
        psql("CREATE DATABASE " + db, "postgres")
        self.addCleanup(psql, "DROP DATABASE " + db, "postgres")
        migrate(db)
        load_demo(db)
        previous = ingestion_state(db)
        load_demo(db)
        self.assertEqual(ingestion_state(db), previous)
