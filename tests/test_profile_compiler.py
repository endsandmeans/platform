from contextlib import closing, redirect_stderr
from io import StringIO
import sqlite3
import unittest
from unittest.mock import MagicMock, Mock, patch

from psycopg.errors import ConfigurationLimitExceeded

from scripts.profile_overview_index import compile_profile_beneficiaries
from scripts.profile_receipt_trace_index import compile_profile_receipt_traces
from scripts.profile_records_index import compile_profile_records


class ProfileCompilerTest(unittest.TestCase):
    def test_one_restricted_beneficiary_entry_requires_complete_live_profile(self):
        pg = MagicMock()
        admitted = {"source_id": "filing"}
        restricted = {"source_id": "restricted filing"}
        pg.cursor.return_value.__enter__.return_value.__iter__.return_value = iter([
            ("first", "first", "second", admitted),
            ("first", "first", "second", restricted),
            ("first", "first", "second", admitted),
            ("second", "first", "second", admitted),
            ("third", "third", "unavailable", admitted),
        ])
        self.assertEqual(
            compile_profile_beneficiaries(pg, {"first", "second", "third"}, {"filing"}, {"first", "second", "third"}),
            {"first": None, "second": [admitted], "third": None},
        )

    def test_execution_limit_discards_partial_beneficiary_statements(self):
        pg = MagicMock()

        def filed_rows():
            yield "first", "first", "second", {"source_id": "filing"}
            raise ConfigurationLimitExceeded("temporary file size exceeds temp_file_limit")

        pg.cursor.return_value.__enter__.return_value.__iter__.return_value = filed_rows()
        with redirect_stderr(StringIO()):
            self.assertIsNone(compile_profile_beneficiaries(pg, {"first"}, {"filing"}, {"first", "second"}))

    def test_execution_limit_discards_partial_profile_records(self):
        pg = Mock()
        pg.execute.return_value.fetchone.return_value = (True,)
        with closing(sqlite3.connect(":memory:")) as index:
            index.executescript("""
                PRAGMA journal_mode=OFF;
                CREATE TABLE member(org TEXT,entry INTEGER);
                CREATE TABLE entry(id INTEGER,record TEXT,kind TEXT);
                CREATE TABLE profile_relationship_coverage(complete INTEGER);
                CREATE TABLE profile_relationship_edge(assertion_id TEXT PRIMARY KEY,payload BLOB NOT NULL);
                CREATE TABLE profile_relationship_diagram(assertion_id TEXT PRIMARY KEY,payload BLOB NOT NULL);
                CREATE TABLE profile_relationship_total(organization TEXT PRIMARY KEY,payload BLOB NOT NULL);
                CREATE TABLE public_entry(page TEXT NOT NULL);
                INSERT INTO public_entry VALUES ('verified homepage');
            """)

            def stage_then_exhaust_storage(*_):
                index.execute("INSERT INTO profile_relationship_edge VALUES ('eligible assertion',X'01')")
                index.execute("INSERT INTO profile_relationship_diagram VALUES ('eligible assertion',X'02')")
                index.execute("INSERT INTO profile_relationship_total VALUES ('eligible organization',X'03')")
                raise ConfigurationLimitExceeded("temporary file size exceeds temp_file_limit")

            messages = StringIO()
            with patch("scripts.profile_records_index.stage_profile_records", side_effect=stage_then_exhaust_storage):
                with redirect_stderr(messages):
                    compile_profile_records(pg, index, set(), set())

            self.assertIn("Skipping compiled profile relationships", messages.getvalue())
            self.assertEqual(index.execute("SELECT * FROM profile_relationship_edge").fetchall(), [])
            self.assertEqual(index.execute("SELECT * FROM profile_relationship_diagram").fetchall(), [])
            self.assertEqual(index.execute("SELECT * FROM profile_relationship_total").fetchall(), [])
            self.assertEqual(index.execute("SELECT * FROM profile_relationship_coverage").fetchall(), [])
            self.assertEqual(index.execute("SELECT page FROM public_entry").fetchone(), ("verified homepage",))

    def test_execution_limit_discards_partial_receipt_traces(self):
        pg = MagicMock()
        pg.execute.return_value.fetchall.return_value = [("first", "committee", 1), ("second", "committee", 1)]
        pg.execute.return_value.fetchone.return_value = ("32MB",)

        def trace_rows():
            evidence = [{"assertion_id": "assertion", "source_id": "filing"}]
            yield "first", {"evidence": evidence}
            yield "second", {"evidence": evidence}
            raise ConfigurationLimitExceeded("temporary file size exceeds temp_file_limit")

        pg.cursor.return_value.__enter__.return_value.__iter__.return_value = trace_rows()
        with closing(sqlite3.connect(":memory:")) as index:
            index.executescript("""
                PRAGMA journal_mode=OFF;
                CREATE TABLE profile_receipt_trace(organization TEXT PRIMARY KEY,payload BLOB NOT NULL);
            """)
            messages = StringIO()
            with redirect_stderr(messages):
                compile_profile_receipt_traces(pg, index, {"first", "second"}, {"assertion"}, {"filing"})
            self.assertIn("Skipping compiled receipt traces", messages.getvalue())
            self.assertEqual(index.execute("SELECT * FROM profile_receipt_trace").fetchall(), [])
