from contextlib import closing, redirect_stderr
from io import StringIO
import sqlite3
import unittest
from unittest.mock import Mock, patch

from psycopg.errors import ConfigurationLimitExceeded

from scripts.profile_records_index import compile_profile_records


class ProfileCompilerTest(unittest.TestCase):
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
