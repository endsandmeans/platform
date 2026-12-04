import json
import unittest
from uuid import uuid4

from scripts.api_contract import MANIFEST, READERS, check_read_grants, describe, incompatible, prior_contract
from scripts.db import migrate, psql, start, writer


class PublicDataContract(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        start()
        cls.database = "em_test_" + uuid4().hex
        psql("CREATE DATABASE " + cls.database, "postgres")
        cls.addClassCleanup(psql, "DROP DATABASE " + cls.database, "postgres")
        migrate(cls.database)
        cls.baseline = json.loads(MANIFEST.read_text())

    def test_both_readers_can_consume_every_v1_member(self):
        with writer(self.database) as db:
            self.assertEqual(describe(db), self.baseline)
            prior = prior_contract()
            if prior is not None:
                self.assertEqual(incompatible(prior, self.baseline), [])
            for role in READERS:
                self.assertEqual(check_read_grants(db, role), [])
                db.execute("SET LOCAL ROLE " + role)
                self.assertEqual(db.execute("SELECT major_version FROM api.contract_version").fetchone(), (1,))
                for view in self.baseline["views"]:
                    cursor = db.execute("SELECT * FROM api." + view + " LIMIT 0")
                    self.assertEqual([c.name for c in cursor.description],
                                     [col.split(" ")[0] for col in self.baseline["views"][view]])
                db.execute("RESET ROLE")

    def test_new_namespace_and_additive_fields_preserve_v1(self):
        with writer(self.database) as db:
            db.execute("CREATE SCHEMA api_v2")
            db.execute("CREATE VIEW api_v2.contract_version AS SELECT 'two'::text AS edition")
            db.execute("CREATE OR REPLACE VIEW api.contract_version AS SELECT 1::integer major_version, 0::integer minor_version")
            self.assertEqual(incompatible(self.baseline, describe(db)), [])
            db.rollback()

    def test_breaking_columns_functions_and_grants_are_detected(self):
        with writer(self.database) as db:
            db.execute("ALTER VIEW api.contract_version RENAME COLUMN major_version TO edition")
            db.execute("ALTER FUNCTION api.walk(uuid,integer) RENAME TO changed_walk")
            db.execute("REVOKE SELECT ON api.contract_version FROM em_reader")
            problems = incompatible(self.baseline, describe(db))
            self.assertTrue(any("api.contract_version" in p for p in problems))
            self.assertTrue(any("api.walk(" in p for p in problems))
            self.assertIn("contract_version", check_read_grants(db,"em_reader"))
            self.assertEqual(check_read_grants(db,"em_demo_reader"), [])
            db.rollback()
