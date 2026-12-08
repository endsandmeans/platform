"""Exercise the public artifact gate against fictional Git blobs and history."""
from io import BytesIO
import json
import os
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory
import unittest

from scripts.check_repository_artifacts import (
    DATA_LIMIT, DISCLOSURE_CONFIG, PRIVATE_MARKER, ROOT, classification, inspect, scan_disclosure,
)


class RepositoryArtifacts(unittest.TestCase):
    def repository(self, *, allowlist=()):
        scratch = ROOT / ".scratch" / "artifact-guard"
        scratch.mkdir(parents=True, exist_ok=True)
        temporary = TemporaryDirectory(dir=scratch)
        self.addCleanup(temporary.cleanup)
        root = Path(temporary.name)
        self.git(root, "init", "-q")
        config = root / DISCLOSURE_CONFIG
        config.parent.mkdir()
        config.write_text(json.dumps({"private_paths": ["runs/", "docs/archived.md"],
                                      "identifier_allowlist": list(allowlist)}))
        self.git(root, "add", DISCLOSURE_CONFIG)
        self.git(root, "commit", "-qm", "Register fictional control")
        return root

    def git(self, root, *args):
        subprocess.run(["git", "-c", "user.name=Fixture", "-c", "user.email=fixture@example.invalid",
                        "-c", "commit.gpgsign=false", *args], cwd=root, check=True, capture_output=True)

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
            ("eslint-suppressions.json", b"{}", 2),
            ("migrations/001_example.sql", b"CREATE TABLE example (id int);", 30),
        ]:
            self.assertIsNone(classification(path, content, size), path)

    def test_staged_snapshot_and_deleted_history(self):
        root = self.repository()
        path = root / "fixture.md"
        path.write_bytes(b"PGDMP\x01fictional-test-only")
        self.git(root, "add", "fixture.md")
        path.write_text("# Harmless working copy\n")
        failures, _ = inspect(root)
        self.assertEqual([reason for _, reason in failures], ["database dump"])
        self.git(root, "commit", "-qm", "Store fictional trap")
        path.unlink()
        self.git(root, "add", "-u")
        self.git(root, "commit", "-qm", "Remove fictional trap")
        self.assertEqual(inspect(root)[0], [])
        self.assertEqual(inspect(root, True)[0], failures)

    def test_private_payloads_are_rejected_in_index_tree_and_deleted_history(self):
        root = self.repository()
        private_url = b"https://github.com/" + b"endsandmeans/platform-private"
        cases = {
            "marker.md": (PRIVATE_MARKER, "private marker"),
            "link.md": (private_url + b"/blob/main/notes.md", "private repository deep link"),
        }
        for name, (payload, _) in cases.items():
            # Split the payload between the initial prefix and the next
            # streaming read. Both exceptions remain in scope past 64 KiB.
            (root / name).write_bytes(b"x" * DATA_LIMIT + payload)
        (root / "companion-root.md").write_bytes(private_url + b"/?tab=readme")
        self.git(root, "add", ".")
        expected = sorted(reason for _, reason in cases.values())

        def reasons(**options):
            return sorted(reason for _, reason in inspect(root, **options)[0])

        self.assertEqual(reasons(), expected)
        self.git(root, "commit", "-qm", "Store fictional disclosures")
        self.assertEqual(reasons(current_tree=True), expected)
        for name in cases:
            (root / name).unlink()
        self.git(root, "commit", "-qam", "Remove fictional disclosures")
        self.assertEqual(reasons(), [])
        self.assertEqual(reasons(history=True), expected)

    def test_private_paths_are_current_only_and_follow_staged_configuration(self):
        root = self.repository()
        for name in ("runs/sample.md", "docs/archived.md", "docs/runs/sample.md"):
            path = root / name
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text("Fictional " + name)
        self.git(root, "add", ".")
        config = root / DISCLOSURE_CONFIG
        staged = config.read_bytes()
        config.write_text('{"private_paths": [], "identifier_allowlist": []}')
        failures = ["private companion path", "private companion path"]
        self.assertEqual([reason for _, reason in inspect(root)[0]], failures)
        self.git(root, "commit", "-qm", "Store examples under each path")
        self.assertEqual([reason for _, reason in inspect(root, current_tree=True)[0]], failures)
        self.assertEqual(inspect(root, history=True)[0], [])
        config.write_bytes(staged)

    def test_private_link_guard_accepts_root_and_detects_direct_variants(self):
        repository = b"endsandmeans/" + b"platform-private"
        github = b"https://github.com/" + repository
        for url in (github, github + b"/?tab=readme", github + b".git"):
            self.assertEqual(scan_disclosure(BytesIO(), url, None)[0], set())
        for url in (
            b"//www.github.com/" + repository + b"/issues/42",
            github + b".git/info/refs",
            github + b"%2fblob/main/notes.md",
            b"https://api.github.com/repos/" + repository + b"/contents/notes.md",
            b"https://raw.githubusercontent.com/" + repository + b"/main/notes.md",
        ):
            self.assertEqual(scan_disclosure(BytesIO(), url, None)[0], {"private repository deep link"})

    def test_identifiers_use_the_registered_allowlist_and_source_scope(self):
        allowed = "C" + "8" * 8
        new_committee = b"C" + b"7" * 8
        new_ein = b"10-" + b"8" * 7
        bare_ein = b"9" * 9
        root = self.repository(allowlist=[allowed])
        (root / "notes.md").write_text(allowed)
        for folder in ("tests/fixtures", "ingestion/terms"):
            path = root / folder / "example.md"
            path.parent.mkdir(parents=True)
            path.write_bytes(new_committee)
        (root / "snippet.py").write_bytes(b"# " + new_committee)
        (root / "example.json").write_bytes(b'{"record":"' + new_ein + b'"}')
        (root / "other.md").write_bytes(bare_ein)
        self.git(root, "add", ".")
        reasons = sorted(reason for _, reason in inspect(root)[0])
        self.assertEqual(reasons, ["unapproved identifier"] * 3 + ["unregistered data outside synthetic fixtures"])
        for following in (b"Z", b" "):
            data = b" " * (DATA_LIMIT - len(bare_ein)) + bare_ein + following
            findings, scanned = scan_disclosure(BytesIO(data[DATA_LIMIT:]), data[:DATA_LIMIT], set())
            self.assertEqual(scanned, len(data))
            self.assertEqual(findings, {"unapproved identifier"} if following == b" " else set())

    def test_hooks_use_the_staged_gate_and_reject_other_remotes(self):
        root = self.repository()
        remote = "https://github.com/endsandmeans/"
        hook = ROOT / ".githooks/pre-push"
        for url in (remote + "platform.git", "git@github.com:endsandmeans/platform"):
            self.assertEqual(subprocess.run([hook, "origin", url], capture_output=True).returncode, 0)
        for url in (remote + "platform-private.git", "git@github.example:endsandmeans/platform"):
            self.assertEqual(subprocess.run([hook, "origin", url], capture_output=True).returncode, 1)

        subprocess.run(["make", "-f", str(ROOT / "Makefile"), "setup-hooks"], cwd=root,
                       check=True, capture_output=True)
        self.assertEqual(subprocess.check_output(["git", "config", "--get", "core.hooksPath"],
                                                 cwd=root, text=True).strip(), ".githooks")

        tools = root / "bin"
        tools.mkdir()
        for name in ("make", "gitleaks"):
            path = tools / name
            path.write_text('#!/bin/sh\nprintf "%s %s\\n" "${0##*/}" "$*"\n')
            path.chmod(0o755)
        result = subprocess.run(["/bin/sh", ROOT / ".githooks/pre-commit"], cwd=root,
                                env={**os.environ, "PATH": str(tools)}, capture_output=True, text=True, check=True)
        self.assertEqual(result.stdout.splitlines(), [
            "make test-repository-artifacts", "gitleaks git --staged --redact --no-banner .",
        ])
