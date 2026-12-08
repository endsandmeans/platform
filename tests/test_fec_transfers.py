import copy
import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
from uuid import uuid4
from zipfile import ZipFile

from ingestion import fec_transfers as connector
from tests.test_idempotency import ingestion_state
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
                    "total_disbursements": "850.00",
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
                    ("filings", connector.snapshot_digest([{k:r[k] for k in connector.FILING_FIELDS} for r in history])),
                    ("disbursements", connector.snapshot_digest(items)),
                ):
                    manifest[key]["sha256"] = digest
                manifest["filing_controls_sha256"] = connector.snapshot_digest([
                    {k: r[k] for k in ("file_number", "total_disbursements")} for r in history])
                return connector.ingest(
                    bulk, master, history, items, db=self.db, config=manifest
                )

            def reader(sql, role="em_local_samples_reader"):
                return psql(
                    "SET SESSION AUTHORIZATION " + role + "; " + sql, self.db
                ).stdout.strip()

            self.assertEqual(release(filings, details), (1, 1, 1))
            previous = ingestion_state(self.db)
            self.assertEqual(release(filings, details), (1, 1, 1))
            self.assertEqual(ingestion_state(self.db), previous)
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
            self.assertEqual(reader("SELECT reconciliation_checks->>'sample_records' FROM api.coverage"), "matched")
            self.assertEqual(reader("SELECT reconciliation_checks->>'itemized_amount' FROM api.coverage"), "matched")
            self.assertEqual(reader("SELECT reconciliation_checks->>'filing_disbursements' FROM api.coverage"), "not_comparable")
            self.assertEqual(psql("SELECT expected FROM core.import_control WHERE control='filing_disbursements'",self.db).stdout.strip(),"850.00")
            self.assertEqual(reader("SELECT count(*) FROM api.unreconciled_assertion"), "0")
            self.assertEqual(psql("SELECT count(*) FROM core.import_assessment",self.db).stdout.strip(),"1")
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
            self.assertEqual(reader("SELECT count(*),sum(amount),currency FROM api.transfer GROUP BY currency"), "1|100.43|USD")
            self.assertEqual(reader("SELECT count(*),sum(amount::numeric) FROM api.edge_record WHERE currency='USD'"), "1|100.43")
            self.assertEqual(psql("SELECT count(*),sum(amount) FROM core.transfer", self.db).stdout.strip(), "2|200.85")
            amended = ingestion_state(self.db)
            self.assertEqual(release(filings, corrected), (1, 1, 1))
            self.assertEqual(ingestion_state(self.db), amended)
            self.assertEqual(reader("SELECT revision FROM api.relationship"), "3")
            self.assertEqual(
                psql(
                    "SELECT count(*) FROM core.connector_snapshot", self.db
                ).stdout.strip(),
                "3",
            )
            published = reader("SELECT data_version FROM api.data_version")
            build = connector.build_payload
            def changed_amount(*args):
                payload = build(*args)
                payload["transfers"][0]["amount"] = "99.44"
                return payload
            altered = [{**details[0], "disbursement_amount": "100.44"}]
            with patch.object(connector, "build_payload", side_effect=changed_amount):
                with self.assertRaisesRegex(ValueError, "unreconciled.*itemized_amount"):
                    release(filings, altered)
            self.assertEqual(reader("SELECT amount FROM api.transfer"), "99.44")
            self.assertEqual(reader("SELECT reconciliation_status FROM api.coverage"), "unreconciled")
            self.assertEqual(reader("SELECT reconciliation_checks->>'itemized_amount' FROM api.coverage"), "mismatch")
            self.assertEqual(reader("SELECT count(*) FROM api.unreconciled_assertion"), "1")
            self.assertEqual(reader("SELECT count(*) FROM api.unreconciled_assertion", "em_demo_reader"), "0")
            self.assertNotEqual(reader("SELECT data_version FROM api.data_version"), published)
            with self.assertRaisesRegex(ValueError, "checksum"):
                connector.ingest(bulk, master, filings, details, self.db, {**connector.MANIFEST,"terms_key":install(self.db,"fec")})
