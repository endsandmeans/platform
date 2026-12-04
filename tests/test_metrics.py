import json
from uuid import uuid4
import unittest

from scripts.db import ROOT, migrate, psql, start, writer
from psycopg.types.json import Jsonb


class MetricRegistry(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        start()
        cls.db = "em_test_" + uuid4().hex
        psql("CREATE DATABASE " + cls.db, "postgres")
        cls.addClassCleanup(psql, "DROP DATABASE " + cls.db, "postgres")
        migrate(cls.db)

    def test_database_contract_and_immutable_editions(self):
        methods=json.loads((ROOT/"apps/web/ui/metric-registry.json").read_text())
        with writer(self.db) as db:
            db.execute("SET LOCAL ROLE em_demo_reader")
            self.assertRegex(db.execute("SELECT data_version FROM api.data_version").fetchone()[0],r"^em1-[0-9a-f]{24}$")
            rows=db.execute("SELECT metric,version,definition FROM api.metric_definition").fetchall()
            for metric,version,definition in rows:
                self.assertEqual(definition,methods[metric][str(version)])
                for routine in definition.get("database",[]):
                    self.assertTrue(db.execute("SELECT EXISTS(SELECT FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname||'.'||p.proname=%s)",(routine,)).fetchone()[0],routine)
            self.assertEqual(len(rows),sum(map(len,methods.values())))
        altered=methods["internal_known"]["1"].copy()
        altered["formula"]="A different calculation"
        with self.assertRaisesRegex(RuntimeError,"changed or removed"), writer(self.db) as db:
            db.execute("SELECT core.install_metric_definitions(%s)",(Jsonb({**methods,"internal_known":{"1":altered}}),))
        with writer(self.db) as db:
            previous=db.execute("SELECT data_version FROM api.data_version").fetchone()
            db.execute("SELECT core.install_metric_definitions(%s)",(Jsonb({**methods,"internal_known":{**methods["internal_known"],"2":altered}}),))
            self.assertNotEqual(previous,db.execute("SELECT data_version FROM api.data_version").fetchone())
            self.assertEqual(db.execute("SELECT count(*) FROM api.metric_definition WHERE metric='internal_known'").fetchone()[0],2)
