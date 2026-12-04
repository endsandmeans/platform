"""Release stamps bind reader-visible inputs and stay fixed on replay."""
import unittest
from uuid import uuid4

from scripts.db import load_demo, migrate, psql, start
from tests.test_data import uid
from tests.test_suppression import decision


class PublishedDataVersion(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        start()
        cls.db = "em_test_" + uuid4().hex
        psql("CREATE DATABASE " + cls.db, "postgres")
        cls.addClassCleanup(psql, "DROP DATABASE " + cls.db, "postgres")
        migrate(cls.db)
        load_demo(cls.db)

    def version(self, role="em_demo_reader"):
        return psql(f"SET SESSION AUTHORIZATION {role};SELECT data_version FROM api.data_version", self.db).stdout.strip()

    def test_receipts_reviews_methods_and_reader_isolation(self):
        blank_public = self.version("em_reader")
        original = self.version()
        self.assertRegex(original, r"^em1-[0-9a-f]{24}$")
        self.assertNotEqual(original, blank_public)
        load_demo(self.db)
        self.assertEqual(self.version(), original)
        psql(f"SELECT core.record_review('synthetic','{uid(202)}',NULL,'hold',NULL,NULL,'Fixture editor','Fixture review change')", self.db)
        held = self.version()
        self.assertNotEqual(held, original)
        self.assertEqual(self.version("em_reader"),blank_public)
        psql(decision("assertion",uid(201)),self.db)
        withheld=self.version()
        self.assertNotEqual(withheld,held)
        psql("""INSERT INTO core.import_run(dataset,source,period,jurisdiction,archive_sha256,sample_rule,eligible_count,selected_count,terms_key)
            VALUES('synthetic','volume fixture','2024','Fictional register',repeat('a',64),'all',10,10,'synthetic')""",self.db)
        release=self.version()
        self.assertNotEqual(release,withheld)
        psql("UPDATE core.import_run SET imported_at=now() WHERE dataset='synthetic'",self.db)
        self.assertEqual(self.version(), release)
        self.assertEqual(self.version("em_reader"),blank_public)
        psql("INSERT INTO core.methodology VALUES ('2','Generated methodology revision')",self.db)
        self.assertEqual(release,self.version())
        psql("UPDATE core.publication_methodology SET version='2'",self.db)
        self.assertNotEqual(release,self.version())
