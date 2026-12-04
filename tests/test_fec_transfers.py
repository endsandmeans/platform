import copy
import json
import tempfile
import unittest
from pathlib import Path
from uuid import uuid4
from zipfile import ZipFile

from ingestion import fec_transfers as connector
from tests.terms_fixture import install
from scripts.db import ROOT, migrate, psql, start


class CommitteeTransfers(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        start()
        cls.db = "em_fec_" + uuid4().hex
        psql("CREATE DATABASE " + cls.db, "postgres")
        cls.addClassCleanup(psql, "DROP DATABASE " + cls.db, "postgres")
        migrate(cls.db)

    def test_reconciliation_publication_retirement_and_replay(self):
        with tempfile.TemporaryDirectory(dir=ROOT / ".scratch") as directory:
            root = Path(directory)
            master = root / "register.zip"
            bulk = root / "transfers.zip"
            payer, payee = "C00000001", "C00000002"
            with ZipFile(master, "w") as z:
                z.writestr(
                    "cm.txt",
                    "\n".join(
                        "|".join([key, name] + [""] * 13)
                        for key, name in (
                            (payer, "Fictional filer"),
                            (payee, "Fictional recipient"),
                            ("C00000003", ""),
                        )
                    ),
                )
            fields = [""] * 21
            for i, value in {
                0: payer,
                1: "N",
                2: "Q1",
                4: "201703301234567890",
                5: "24G",
                6: "PAC",
                7: "Unused fixture name",
                13: "03012017",
                14: "100",
                15: payee,
                16: "SB-1",
                17: "123",
                20: "1777000000000000001",
            }.items():
                fields[i] = value
            # A conflicting version outside the publication filter invalidates its entire identity.
            duplicate = fields.copy()
            duplicate[16] = "SB-2"
            reversal = duplicate.copy()
            reversal[14] = "-100"
            memo = fields.copy()
            memo[16] = "SB-3"
            memo[18] = "X"
            individual = fields.copy()
            individual[16] = "SB-4"
            individual[6] = "IND"
            with ZipFile(bulk, "w") as z:
                z.writestr(
                    "itoth.txt",
                    "\n".join(
                        "|".join(row)
                        for row in (fields, duplicate, reversal, memo, individual)
                    ),
                )
            filings = [
                {
                    "file_number": 123,
                    "committee_id": payer,
                    "is_amended": False,
                    "most_recent_file_number": 123,
                    "amendment_chain": [123],
                    "receipt_date": "2017-04-01",
                    "coverage_start_date": "2017-01-01",
                    "coverage_end_date": "2017-03-31",
                    "form_type": "F3X",
                }
            ]
            details = [
                {
                    "committee_id": payer,
                    "recipient_committee_id": payee,
                    "file_number": 123,
                    "transaction_id": "SB-1",
                    "image_number": fields[4],
                    "disbursement_date": "2017-03-01",
                    "disbursement_amount": "100.42",
                    "memoed_subtotal": False,
                    "sub_id": "55",
                    "line_number": "22",
                }
            ]

            def release(history, items):
                manifest = copy.deepcopy(connector.MANIFEST)
                manifest["terms_key"] = install(self.db,"fec")
                for key, digest in (
                    ("transactions", connector.checksum(bulk)),
                    ("committees", connector.checksum(master)),
                    ("filings", connector.snapshot_digest(history)),
                    ("disbursements", connector.snapshot_digest(items)),
                ):
                    manifest[key]["sha256"] = digest
                return connector.ingest(
                    bulk, master, history, items, db=self.db, config=manifest
                )

            def reader(sql, role="em_local_samples_reader"):
                return psql(
                    "SET SESSION AUTHORIZATION " + role + "; " + sql, self.db
                ).stdout.strip()

            self.assertEqual(release(filings, details), (1, 1, 1))
            self.assertEqual(release(filings, details), (1, 1, 1))
            self.assertEqual(reader("SELECT amount FROM api.transfer"), "100.42")
            self.assertEqual(reader("SELECT count(*) FROM api.evidence"), "2")
            self.assertEqual(reader("SELECT count(*) FROM api.source"), "4")
            self.assertEqual(
                reader(
                    "SELECT publisher_item_url FROM api.source WHERE publisher_item_url IS NOT NULL"
                ),
                "https://api.open.fec.gov/v1/schedules/schedule_b/55/?api_key=DEMO_KEY",
            )
            self.assertEqual(
                reader("SELECT count(*) FROM api.transfer", "em_demo_reader"), "0"
            )
            self.assertEqual(
                reader(
                    "SELECT count(*) FROM api.filing_field WHERE value LIKE '%Unused fixture%'"
                ),
                "0",
            )
            self.assertEqual(
                psql(
                    "SELECT count(*) FROM core.source_record WHERE original::text LIKE '%Unused fixture%'",
                    self.db,
                ).stdout.strip(),
                "0",
            )
            withdrawn = [
                {**filings[0], "is_amended": True, "most_recent_file_number": 124}
            ]
            self.assertEqual(release(withdrawn, details), (1, 1, 0))
            self.assertEqual(reader("SELECT count(*) FROM api.transfer"), "0")
            # Replaying an old known snapshot cannot make a withdrawn assertion current.
            release(filings, details)
            self.assertEqual(reader("SELECT count(*) FROM api.relationship"), "0")
            corrected = [{**details[0], "disbursement_amount": "100.43"}]
            self.assertEqual(release(filings, corrected), (1, 1, 1))
            self.assertEqual(reader("SELECT amount FROM api.transfer"), "100.43")
            self.assertEqual(reader("SELECT revision FROM api.relationship"), "3")
            self.assertEqual(
                psql(
                    "SELECT count(*) FROM core.connector_snapshot", self.db
                ).stdout.strip(),
                "3",
            )
            with self.assertRaisesRegex(ValueError, "checksum"):
                connector.ingest(bulk, master, filings, details, self.db, {**connector.MANIFEST,"terms_key":install(self.db,"fec")})
