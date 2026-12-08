import json
import os
import secrets
import subprocess
import sys
import unittest
from uuid import uuid4

from ingestion.filing_participants import grouping_code
from scripts.db import compose, load_demo, migrate, psql, start, writer
from tests.test_idempotency import ingestion_state
from tests.test_data import uid
from tests.test_suppression import decision


class FilingParticipants(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        start()
        cls.db = "em_test_" + uuid4().hex
        psql("CREATE DATABASE " + cls.db, "postgres")
        cls.addClassCleanup(psql, "DROP DATABASE " + cls.db, "postgres")
        migrate(cls.db)
        load_demo(cls.db)

    def test_normalization_boundaries_and_rotation(self):
        key = secrets.token_bytes(32)
        code = grouping_code(key, "contributor", ["Ｆictitious   NAME", "00001", "One"])
        self.assertEqual(code, grouping_code(key, "contributor", ["fictitious name", "00001", " ONE "]))
        for fields in [["fictitious name", "00001", "Two"], ["fictitious", "name 00001", "One"]]:
            self.assertNotEqual(code, grouping_code(key, "contributor", fields))
        self.assertNotEqual(code, grouping_code(secrets.token_bytes(32), "contributor", ["fictitious name", "00001", "one"]))
        self.assertNotEqual(grouping_code(key, "address", ["a"]), grouping_code(key, "individual", ["a"]))

    def test_cli_minimizes_before_storage_and_logs(self):
        name, employer, address = ["SYNTH-" + uuid4().hex for _ in range(3)]
        key = secrets.token_hex(32)
        env = {**os.environ, "PGDATABASE": self.db, "EM_PARTICIPANT_KEY": key}
        common = {"committee": uid(18001), "day": "2026-01-01"}
        contributor = dict(common, line=1001, role="contributor", entity_type="individual", name=name,
                           employer=employer, zip="00000", amount="10.00", currency="EUR")
        lines = [contributor, dict(common, line=1002, role="address", entity_type="address", address=address),
                 dict(common, line=1003, role="bank", entity_type="organization", namespace="SEC CIK", identifier="0000018003")]
        source_id = str(uuid4())
        safe = [{"n": r["line"], "committee": r["committee"], "role": r["role"],
                 "organization": uid(18003) if r["entity_type"] == "organization" else None,
                 "amount": r.get("amount"), "currency": r.get("currency")} for r in lines]
        with writer(self.db) as c:
            c.execute("""INSERT INTO core.source_record(dataset,id,publisher,source_key,version,original_url,
                retrieved_at,published_on,filed_on,terms_key,record_cleared,source_kind,original,extraction,transformation)
                SELECT dataset,%s,publisher,'Synthetic intake test',1,original_url,retrieved_at,'2026-01-01',
                    '2026-01-01',terms_key,record_cleared,source_kind,%s::jsonb,extraction,transformation
                FROM core.source_record WHERE id=%s""", (source_id, json.dumps({"lines":safe}), uid(18203)))
        def run(records):
            result = subprocess.run([sys.executable, "-m", "ingestion.filing_participants", "--source", source_id,
                                     "--key-version", "2"], env=env, input=json.dumps(records), text=True, capture_output=True)
            for value in (name, employer, address, key):
                self.assertNotIn(value, result.stdout + result.stderr)
            return result.returncode
        self.assertEqual(run(lines), 0)
        previous = ingestion_state(self.db)
        self.assertEqual(run(lines), 0)
        self.assertEqual(ingestion_state(self.db), previous)
        self.assertEqual(run([dict(contributor, line=1004), dict(contributor, plaintext_extra=name)]), 1)
        self.assertEqual(run([dict(lines[2], line=1005, namespace="IRS EIN")]), 1)
        self.assertEqual(run([dict(contributor, amount="11.00")]), 1)
        with writer(self.db) as c:
            self.assertEqual(c.execute("SELECT count(*),max(octet_length(private_code)) FROM core.participant_line WHERE line_no>=1000").fetchone(), (3, 32))
            c.execute("SET LOCAL ROLE em_demo_reader")
            self.assertEqual(c.execute("SELECT count(*) FROM api.fact_clock WHERE fact_key='participant/1001' AND first_published_at IS NOT NULL").fetchone()[0], 1)
        command = ["pg_dump", "--data-only", "--no-owner", "-d", self.db]
        if compose():
            command = ["docker", "compose", "exec", "-T", "db", *command, "-U", "postgres"]
        dump = subprocess.run(command, capture_output=True, check=True).stdout
        for value in (name, employer, address, key):
            self.assertNotIn(value.encode(), dump)

    def test_scoped_overlap_denominators_locators_and_withdrawal(self):
        with writer(self.db) as c:
            c.execute("SET LOCAL ROLE em_demo_reader")
            args = ([uid(18001), uid(18002)], "2025-05-01", "2025-05-15")
            sql = "SELECT overlap_count,amount,share,evidence FROM api.contributor_comparison(%s::uuid[],%s,%s) ORDER BY committee_id,amount DESC"
            rows = c.execute(sql, args).fetchall()
            self.assertEqual([(n, amount, share) for n, amount, share, _ in rows], [(2,50,50),(2,15,15),(2,75,75),(2,25,25)])
            for _, amount, _, evidence in rows:
                lines = [item["line"] for item in evidence]
                self.assertEqual(c.execute("SELECT sum(amount) FROM api.participant_locator WHERE source_id=%s AND line_no=ANY(%s)", (uid(18203), lines)).fetchone()[0], amount)
            self.assertEqual(c.execute("""SELECT role,committee_count FROM api.infrastructure_in_period(NULL,'2025-12-31')
                WHERE committee_count=1""").fetchall(), [("custodian", 1)])
            self.assertFalse(c.execute(sql, (args[0], "2025-05-11", "2025-05-15")).fetchall())
            self.assertEqual(c.execute("SELECT count(*) FROM api.identifier_locator WHERE source_id=%s", (uid(18203),)).fetchone()[0], 4)
            self.assertFalse(c.execute("SELECT has_schema_privilege(current_user,'core','USAGE')").fetchone()[0])
            version = c.execute("SELECT data_version FROM api.data_version").fetchone()
            c.execute("RESET ROLE")
            c.execute(decision("source", uid(18203)))
            c.execute("SET LOCAL ROLE em_demo_reader")
            self.assertFalse(c.execute(sql, args).fetchall())
            self.assertFalse(c.execute("SELECT * FROM api.identifier_locator").fetchall())
            self.assertNotEqual(version, c.execute("SELECT data_version FROM api.data_version").fetchone())
            c.rollback()
            c.execute("SET LOCAL ROLE em_reader")
            self.assertFalse(c.execute(sql, args).fetchall())
            self.assertFalse(c.execute("SELECT * FROM api.participant_locator").fetchall())

    def test_newer_filing_closes_earlier_participant_and_identifier_lines(self):
        with writer(self.db) as c:
            c.execute("""INSERT INTO core.source_record(dataset,id,publisher,source_key,version,original_url,
                retrieved_at,published_on,filed_on,terms_key,record_cleared,source_kind,original,extraction,transformation)
                SELECT dataset,gen_random_uuid(),publisher,source_key,2,original_url,now(),published_on,filed_on,
                    terms_key,false,source_kind,'{}',extraction,transformation FROM core.source_record WHERE id=%s""",
                (uid(18203),))
            c.execute("SET LOCAL ROLE em_demo_reader")
            for view in ("participant_locator", "identifier_locator"):
                self.assertFalse(c.execute(f"SELECT line_no FROM api.{view} WHERE source_id=%s", (uid(18203),)).fetchall())
            c.rollback()
