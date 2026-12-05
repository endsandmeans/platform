"""Exercise the public artifact gate against fictional Git blobs and history."""
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory
import unittest

from scripts.check_repository_artifacts import DATA_LIMIT, ROOT, classification, inspect


class RepositoryArtifacts(unittest.TestCase):
    def test_file_identity_and_synthetic_exception(self):
        cases = [
            ("docs/notes.md", b"PGDMP\x01", "dump"),
            ("tests/fixtures/sample.sql", b"-- PostgreSQL database dump\n", "dump"),
            ("docs/evidence.md", b"%PDF-1.7\n", "document"),
            ("tests/fixtures/input.csv", b"EIN,TAX_PERIOD,OBJECT_ID\n", "publisher"),
            ("docs/table.md", b"C00000000|" + b"fictional|" * 14, "publisher"),
            ("tests/fixtures/return.xml", b"<?xml version='1.0'?><Return><ReturnHeader/>", "publisher"),
            ("docs/example.md", b"PK\x03\x04", "archive"),
            ("docs/raw/filing.md", b"example", "private"),
            ("extra/rows.json", b"[]", "unregistered"),
            ("package-lock.json", b"[]", "unrecognized"),
            ("docs/spec.json", b"[]", "unrecognized"),
            ("governance/computation.json", b"{}", "above"),
        ]
        for path, content, reason in cases:
            with self.subTest(path=path, reason=reason):
                size = DATA_LIMIT + 1 if reason == "above" else len(content)
                self.assertIn(reason, classification(path, content, size))
        for path, content, size in [
            ("tests/fixtures/generated.json", b'{"fictional":true}', DATA_LIMIT + 1),
            ("docs/spec.md", b"# Specification", DATA_LIMIT + 1),
            ("governance/computation.json", b"{}", 2),
            ("migrations/001_example.sql", b"CREATE TABLE example (id int);", 30),
        ]:
            self.assertIsNone(classification(path, content, size), path)

    def test_staged_snapshot_and_deleted_history(self):
        scratch = ROOT / ".scratch" / "artifact-guard"
        scratch.mkdir(parents=True, exist_ok=True)
        with TemporaryDirectory(dir=scratch) as temp:
            root = Path(temp)

            def git(*args):
                subprocess.run(["git", "-c", "user.name=Fixture", "-c", "user.email=fixture@example.invalid",
                                "-c", "commit.gpgsign=false", *args], cwd=root, check=True, capture_output=True)

            git("init", "-q")
            path = root / "fixture.md"
            path.write_bytes(b"PGDMP\x01fictional-test-only")
            git("add", "fixture.md")
            path.write_text("# Harmless working copy\n")
            failures, _ = inspect(root, False)
            self.assertEqual([reason for _, reason in failures], ["database dump"])
            git("commit", "-qm", "Store fictional trap")
            path.unlink()
            git("add", "-u")
            git("commit", "-qm", "Remove fictional trap")
            self.assertEqual(inspect(root, False), ([], 0))
            self.assertEqual(inspect(root, True)[0], failures)
