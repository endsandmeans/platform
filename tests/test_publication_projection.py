"""Compare the opt-in indexed reader with v1 through real publication changes."""

from contextlib import redirect_stdout
from io import StringIO
import unittest
from uuid import uuid4

from psycopg import sql

from scripts.db import load_demo, migrate, psql, start, writer
from scripts.publication_projection.prototype import install, refresh
from tests.test_accounting_properties import Line, write_filing
from tests.test_data import uid
from tests.test_resolution import decide, observe
from tests.test_suppression import decision
from tests.terms_fixture import install as install_fixture_terms


def snapshot(conn, role="em_demo_reader"):
    conn.execute(sql.SQL("SET LOCAL ROLE {}").format(sql.Identifier(role)))
    try:
        results = {}
        for name in ("entity", "entity_redirect", "source", "relationship", "edge_record",
                     "transfer", "transfer_diagram_entry", "evidence", "filing_field", "stated_objective",
                     "default_anchor_ranking", "relationship_search_entry", "relationship_documentation", "data_version"):
            results[name] = conn.execute(sql.SQL("SELECT to_jsonb(r) FROM {} r ORDER BY to_jsonb(r)")
                                         .format(sql.Identifier("api", name))).fetchall()
        results["totals"] = conn.execute(
            "SELECT * FROM api.boundary_totals(%s::uuid[]) ORDER BY currency", ([uid(2), uid(3)],)
        ).fetchall()
        return results
    finally:
        conn.execute("RESET ROLE")


class PublicationProjection(unittest.TestCase):
    def setUp(self):
        start()
        self.db = "em_test_" + uuid4().hex
        psql("CREATE DATABASE " + self.db, "postgres")
        self.addCleanup(psql, "DROP DATABASE " + self.db, "postgres")
        migrate(self.db)
        load_demo(self.db)
        terms = install_fixture_terms(self.db, "irs")
        with writer(self.db) as conn:
            conn.cursor().executemany("""
                INSERT INTO core.source_record(dataset,id,publisher,source_key,version,original_url,
                    retrieved_at,published_on,terms_key,record_cleared,source_kind,original,extraction,transformation)
                VALUES (%s,%s,'Fictional register','fixture-entry',1,'https://example.invalid/entry',
                    '2025-01-01','2025-01-01',%s,true,'primary','{"FILE_NUM":"FX-FILING-1"}','Generated input','Exact field')
            """, [("public_record", uid(9901), terms), ("synthetic", uid(9902), "synthetic")])
            self.before = {role: snapshot(conn, role) for role in
                          ("em_demo_reader", "em_reader", "em_local_samples_reader")}
        install(self.db)

    def build(self, conn):
        with redirect_stdout(StringIO()):
            refresh(self.db, conn=conn)

    def assert_rebuild_matches(self, conn):
        self.assertFalse(conn.execute("SELECT bool_or(ready) FROM publication.state").fetchone()[0])
        expected = snapshot(conn)
        self.build(conn)
        self.assertEqual(snapshot(conn), expected)
        # Detail is fetched after traversal. Each admitted edge must have
        # exactly one documentation record, even if its date is unknown.
        self.assertCountEqual(
            [row["id"] for (row,) in expected["edge_record"]],
            [row["assertion_id"] for (row,) in expected["relationship_documentation"]],
        )
        return expected

    def assert_independent_filing_transfers(self, records):
        surviving = {r["assertion_id"] for (r,) in records}
        self.assertEqual(surviving, {uid(n) for n in range(18101, 18106)})

    def test_committed_withdrawal_after_refresh(self):
        # A second writer cannot change publication inputs while the snapshot
        # is being installed. Once committed, its withdrawal wins on a fresh read.
        with writer(self.db) as rebuilding:
            self.build(rebuilding)
            with self.assertRaisesRegex(RuntimeError, "lock timeout"):
                with writer(self.db) as withdrawing:
                    withdrawing.execute("SET LOCAL lock_timeout='100ms'")
                    withdrawing.execute(decision("source", uid(101)))
        try:
            psql(decision("source", uid(101)), self.db)
            with writer(self.db) as reading:
                self.assertFalse(reading.execute("SELECT bool_or(ready) FROM publication.state").fetchone()[0])
                self.assert_independent_filing_transfers(snapshot(reading)["transfer"])
                reading.execute("SET LOCAL ROLE em_demo_reader")
                self.assertEqual(reading.execute(
                    "SELECT count(*) FROM publication.relationship_input").fetchone()[0], 0)
        finally:
            psql(decision("source", uid(102), "release"), self.db)

    def test_publication_changes_and_reader_parity(self):
        with writer(self.db) as conn:
            self.build(conn)
            for role, expected in self.before.items():
                self.assertEqual(snapshot(conn, role), expected)
            for role in self.before:
                self.assertFalse(conn.execute(
                    "SELECT has_table_privilege(%s,'publication.relationship','SELECT')", (role,)
                ).fetchone()[0])
            conn.execute("SELECT set_config('endsandmeans.documentation_day','2035-04-06',true)")
            dated = snapshot(conn)["relationship_documentation"]
            self.assertTrue(dated)
            self.assertTrue(all(row["documentation"]["as_of"] == "2035-04-06" for (row,) in dated))
            conn.execute("SELECT set_config('endsandmeans.documentation_day','',true)")
            self.assertTrue(self.before["em_demo_reader"]["totals"])
            self.assertTrue(self.before["em_demo_reader"]["stated_objective"])
            self.assertTrue(self.before["em_demo_reader"]["filing_field"])
            self.assertEqual(len(self.before["em_local_samples_reader"]["source"]), 1)
            self.assertFalse(self.before["em_reader"]["source"])
            for kind, target in (("source", 101), ("source", 103), ("assertion", 201)):
                with self.subTest(kind=kind, target=target):
                    conn.execute(decision(kind, uid(target)))
                    changed = self.assert_rebuild_matches(conn)
                    self.assertNotEqual(changed["relationship"], self.before["em_demo_reader"]["relationship"])
                    if target == 101:
                        self.assertFalse(changed["totals"])
                        self.assert_independent_filing_transfers(changed["transfer"])
                    conn.execute(decision(kind, uid(target), "release"))
                    self.assert_rebuild_matches(conn)
            conn.execute("UPDATE core.source_terms SET flagged=true WHERE terms_key='synthetic'")
            withheld = self.assert_rebuild_matches(conn)
            for key in ("source", "relationship", "transfer", "transfer_diagram_entry", "evidence", "totals"):
                self.assertFalse(withheld[key])
            conn.rollback()

    def test_amendment_review_merge_and_interrupted_refresh(self):
        with writer(self.db) as conn:
            self.build(conn)
            original = write_filing(conn, 61, 1, Line(2, 3, "USD", 123, "accepted"))
            self.assert_rebuild_matches(conn)
            amendment = write_filing(conn, 61, 2, Line(2, 3, "USD", 456, "accepted"))
            changed = self.assert_rebuild_matches(conn)
            ids = {row["id"] for (row,) in changed["relationship"]}
            self.assertIn(str(amendment), ids)
            self.assertNotIn(str(original), ids)
            conn.execute("SELECT core.record_review('synthetic',%s,NULL,'hold',NULL,NULL,'Fixture editor','Fixture review change')", (amendment,))
            self.assert_rebuild_matches(conn)
            conn.execute(observe(2, 851, 'FX-42') + observe(3, 852, 'FX-42') + decide('merge'))
            self.assertTrue(self.assert_rebuild_matches(conn)["entity_redirect"])
            conn.execute(decide('split'))
            self.assertFalse(self.assert_rebuild_matches(conn)["entity_redirect"])
            conn.execute(decision('source', uid(101)))
            conn.execute("SAVEPOINT rebuild")
            self.build(conn)
            conn.execute("ROLLBACK TO SAVEPOINT rebuild")
            self.assertFalse(conn.execute("SELECT bool_or(ready) FROM publication.state").fetchone()[0])
            self.assert_independent_filing_transfers(snapshot(conn)["transfer"])
            conn.rollback()
