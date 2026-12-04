import json
import unittest
from uuid import uuid4

from scripts.db import load_demo, migrate, psql, start, writer
from tests.test_data import uid
from tests.test_suppression import decision


class DocumentationAge(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        start()
        cls.db = "em_test_" + uuid4().hex
        psql("CREATE DATABASE " + cls.db, "postgres")
        cls.addClassCleanup(psql, "DROP DATABASE " + cls.db, "postgres")
        migrate(cls.db)
        load_demo(cls.db)

    def test_day_boundaries_unknown_and_future(self):
        with writer(self.db) as conn:
            def age(period, day, days=730):
                sources = json.dumps([{"source_id": uid(101), "period": period}])
                return conn.execute("SELECT api.documentation_age(%s::jsonb,%s::date,%s,1)", (sources,day,days)).fetchone()[0]
            self.assertEqual(age(None,"2026-01-01")["status"],"unknown")
            self.assertEqual(age("2025-03-01","2025-03-11",10)["status"],"dated")
            self.assertEqual(age("2025-03-01","2025-03-12",10)["status"],"older")
            self.assertEqual(age("2025-Q1","2025-04-05",10)["status"],"uncertain")
            self.assertEqual(age("2025-08","2025-09-01")["age_min_days"],1)
            self.assertEqual(age("2027","2026-01-01")["status"],"future")

    def test_only_admitted_support_can_advance_a_relationship(self):
        with writer(self.db) as conn:
            for n, period, stance in [(891,"2026","supports"),(892,"2026-03-12","supports"),
                                      (893,"2028","challenges"),(894,None,"supports")]:
                conn.execute("""
                    INSERT INTO core.source_record(dataset,id,publisher,source_key,version,original_url,retrieved_at,
                       published_on,partial_publication,terms_key,record_cleared,source_kind,original,extraction,transformation)
                    VALUES('synthetic',%s,'Fictional date register',%s,1,'https://example.invalid/register','2099-01-01',
                       %s::date,%s,'synthetic',true,'primary','{}','fixture','fixture')
                """,(uid(n),str(n),period if period and len(period)==10 else None,period if period and len(period)<10 else None))
                conn.execute("INSERT INTO core.citation VALUES('synthetic',%s,%s,%s,'Fictional line')",(uid(202),uid(n),stance))
            conn.execute("SET LOCAL ROLE em_demo_reader")
            conn.execute("SET LOCAL endsandmeans.documentation_day='2028-06-01'")
            result = conn.execute("SELECT documentation FROM api.relationship_documentation WHERE assertion_id=%s",(uid(202),)).fetchone()[0]
            self.assertEqual(result["as_of"],"2028-06-01")
            self.assertEqual(result["threshold_days"],730)
            self.assertEqual(result["status"],"uncertain")
            self.assertEqual({(r["period"],r["precision"]) for r in result["sources"]},
                             {("2026","year"),("2026-03-12","day")})
            conn.execute("RESET ROLE")
            conn.execute(decision("source",uid(891)))
            conn.execute("SET LOCAL ROLE em_demo_reader")
            self.assertIsNone(conn.execute("SELECT documentation FROM api.relationship_documentation WHERE assertion_id=%s",(uid(202),)).fetchone())
            conn.execute("SET LOCAL ROLE em_reader")
            self.assertIsNone(conn.execute("SELECT documentation FROM api.relationship_documentation WHERE assertion_id=%s",(uid(202),)).fetchone())
