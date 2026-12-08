"""Check Git objects without writing their contents or filenames into public logs."""
import argparse
from collections import defaultdict
import json
from pathlib import Path, PurePosixPath
import re
import subprocess

ROOT = Path(__file__).resolve().parents[1]
DATA_LIMIT = 64 * 1024
DISCLOSURE_CONFIG = "governance/repository-disclosure.json"
PRIVATE_MARKER = b"ENDS-AND-MEANS-" + b"PRIVATE-COMPANION/1"
PRIVATE_LINK = re.compile(
    rb"//(?:(?:www\.)?github\.com(?::443)?/|api\.github\.com/repos/|"
    rb"(?:raw\.githubusercontent|codeload\.github)\.com/)"
    rb"endsandmeans/platform-private(?:\.git)?(?:/|%2f)[a-z0-9._~%+-]", re.I
)
IDENTIFIER = re.compile(rb"(?<![A-Za-z0-9])(?:C[0-9]{8}|[0-9]{2}-[0-9]{7}|[0-9]{9})(?![A-Za-z0-9])")
IDENTIFIER_SOURCES = {".md", ".json", ".py", ".sql", ".ts", ".tsx", ".js", ".jsx",
                      ".mjs", ".cjs", ".sh", ".css", ".html", ".yaml", ".yml"}
SOURCE_MANIFESTS = {"ingestion/manifests.json", "ingestion/fec_transfers_manifest.json"}
# Files with structured data outside the fictional fixtures must have a known
# project purpose. The dependency lock is generated metadata with its own shape.
CONFIG = {
    "package.json", "apps/web/tsconfig.json", "compose.yaml", ".github/dependabot.yml", "eslint-suppressions.json",
    "requirements.txt", "requirements-checks.txt",
    "governance/watch-index-v1.json", "governance/ntee-focus-v1.json",
    "governance/explorer-wording.json", "governance/api-v1.json", "governance/computation.json", "governance/public-wording.json", "governance/dependency-licenses.json",
    DISCLOSURE_CONFIG, *SOURCE_MANIFESTS,
    *(f"scripts/publication_projection/{name}.sql" for name in
      ("documentation", "relationship", "state", "volume_controls")),
    *(f"apps/web/ui/{name}.json" for name in (
        "citation-owners", "claim-templates", "component-owners", "control-owners",
        "mechanism-explainers", "metric-registry", "query-owners", "route-owners")),
    *(f"ingestion/terms/{name}" for name in (
        "fec.json", "fec.txt", "fec-privacy.txt", "irs.json", "irs.txt", "synthetic.json", "synthetic.txt")),
}
ARCHIVES = {".zip", ".gz", ".bz2", ".xz", ".zst", ".7z", ".tar", ".tgz", ".rar"}
DATABASES = {".dump", ".backup", ".bak", ".db", ".sqlite", ".sqlite3", ".pgdump"}
DATA = {".csv", ".tsv", ".psv", ".dat", ".data", ".json", ".jsonl", ".ndjson",
        ".bin", ".pkl", ".pickle", ".h5", ".hdf5", ".ods", ".avro", ".dta", ".xml", ".pdf", ".parquet", ".arrow", ".feather", ".xlsx", ".xls", ".txt", ".yaml", ".yml", ".sql"}
PRIVATE_DIRS = {".scratch", ".local", "raw", "dumps", "private"}
DUMP_SIGNATURES = (b"PGDMP", b"SQLite format 3\0")
CONTAINER_SIGNATURES = (b"PK\x03\x04", b"PK\x05\x06", b"\x1f\x8b",
              b"BZh", b"\xfd7zXZ\x00", b"\x28\xb5\x2f\xfd", b"7z\xbc\xaf\x27\x1c", b"Rar!\x1a\x07",
              b"PAR1", b"ARROW1", b"version https://git-lfs.github.com/spec/v1")
PG_DUMP = re.compile(rb"(?im)^(?:-- PostgreSQL (?:database|database cluster) dump\b|COPY\s+[^\r\n]+\s+FROM stdin;\s*$)")
FEC_LINE = re.compile(rb"(?m)^C[0-9]{8}\|[^\r\n]*\|[^\r\n]*(?:\r?$)")
IRS_INDEX = {b"EIN", b"TAX_PERIOD", b"OBJECT_ID"}


def classification(name, prefix, size):
    path = PurePosixPath(name)
    suffix = path.suffix.lower()
    fixture = path.parts[:2] == ("tests", "fixtures")
    if any(part.lower() in PRIVATE_DIRS for part in path.parts[:-1]):
        return "private storage path"
    if path.name.lower() in {"dump.sql", "pg_dump.sql", "pg_dumpall.sql"} or suffix in DATABASES or PG_DUMP.search(prefix) or prefix.startswith(DUMP_SIGNATURES):
        return "database dump"
    if suffix in ARCHIVES or prefix.startswith(CONTAINER_SIGNATURES) or prefix[257:262] == b"ustar":
        return "uninspectable archive, binary dataset or external object"
    first = prefix.removeprefix(b"\xef\xbb\xbf").split(b"\n", 1)[0]
    columns = {field.strip().strip(b'"').upper() for field in first.split(b",")}
    if IRS_INDEX <= columns or (FEC_LINE.search(prefix) and first.count(b"|") >= 12):
        return "publisher bulk records"
    if prefix.lstrip().startswith(b"<") and re.search(rb"<(?:[\w-]+:)?(?:ReturnHeader|ReturnData|IRS990(?:EZ|PF)?)\b", prefix):
        return "publisher return document"
    if name == "docs/spec.json":
        if not re.match(rb'\s*\{\s*"format"\s*:\s*"ends-and-means\.spec/1"\s*,', prefix):
            return "unrecognized specification"
        return None
    if name == "package-lock.json":
        if not re.search(rb'"lockfileVersion"\s*:\s*[0-9]+', prefix) or not re.search(rb'"packages"\s*:\s*\{', prefix):
            return "unrecognized dependency lock"
        return None
    if not fixture and prefix.startswith(b"%PDF-"):
        return "unregistered source document"
    if fixture:
        return None
    if suffix in DATA and size > DATA_LIMIT:
        return "data file above 64 KiB outside synthetic fixtures"
    if name in CONFIG or path.match(".github/workflows/*.yml") or path.match(".github/workflows/*.yaml"):
        return None
    if suffix == ".sql" and (path.parent == PurePosixPath("migrations") or path.parent == PurePosixPath("ingestion")):
        return None
    if suffix in DATA or (first.count(b"|") >= 12 and not name.endswith(".md")):
        return "unregistered data outside synthetic fixtures"
    return None


def git(directory, *args, payload=None):
    return subprocess.run(["git", *args], cwd=directory, input=payload, stdout=subprocess.PIPE, check=True).stdout


def collect(directory, history, current_tree, private_paths):
    blobs = defaultdict(set)
    denied = set()
    if history:
        commits = git(directory, "rev-list", "HEAD").decode().splitlines()
        records = (git(directory, "ls-tree", "-rz", commit) for commit in commits)
    elif current_tree:
        records = [git(directory, "ls-tree", "-rz", "HEAD")]
    else:
        records = [git(directory, "ls-files", "--stage", "-z")]
    for tree in records:
        for row in tree.split(b"\0"):
            if not row:
                continue
            header, raw_name = row.split(b"\t", 1)
            mode, second, third = header.split()
            oid = third if history or current_tree else second
            name = raw_name.decode("utf-8", errors="surrogateescape")
            folded_name = name.casefold()
            if any(folded_name == path.rstrip("/") or path.endswith("/") and folded_name.startswith(path)
                   for path in private_paths):
                denied.add((oid.decode(), "private companion path"))
            if mode == b"160000":
                continue  # A gitlink contains a commit reference, not repository data.
            blobs[oid].add(name)
    return blobs, denied


def disclosure_config(directory, current_tree):
    ref = "HEAD:" if current_tree else ":"
    config = json.loads(git(directory, "show", ref + DISCLOSURE_CONFIG))
    paths = config["private_paths"]
    identifiers = config["identifier_allowlist"]
    if (not isinstance(paths, list) or not all(isinstance(path, str) and path for path in paths)
            or not isinstance(identifiers, list) or not all(
                isinstance(value, str) and IDENTIFIER.fullmatch(value.encode()) for value in identifiers)):
        raise ValueError("Invalid repository disclosure configuration")
    return tuple(path.casefold() for path in paths), {value.encode() for value in identifiers}


def identifier_source(name):
    return (PurePosixPath(name).suffix.lower() in IDENTIFIER_SOURCES
            and not name.startswith(("tests/fixtures/", "ingestion/terms/"))
            and name not in SOURCE_MANIFESTS)


def scan_disclosure(stream, prefix, allowed_identifiers):
    reasons = set()
    previous = b""
    chunk = prefix
    length = 0
    while chunk:
        following = stream.read(DATA_LIMIT)
        window = previous + chunk + following[:1]
        if PRIVATE_MARKER in window:
            reasons.add("private marker")
        if PRIVATE_LINK.search(window):
            reasons.add("private repository deep link")
        if allowed_identifiers is not None and "unapproved identifier" not in reasons:
            # The lookahead byte preserves the right word boundary. Ignore
            # matches starting at the cut edge of the previous window.
            if any((match.start() or not previous) and match.end() <= len(previous) + len(chunk)
                   and match.group() not in allowed_identifiers for match in IDENTIFIER.finditer(window)):
                reasons.add("unapproved identifier")
        length += len(chunk)
        # Each supported marker, URL prefix or identifier fits in this overlap.
        previous, chunk = window[:len(previous) + len(chunk)][-128:], following
    return reasons, length


def inspect(directory, history=False, current_tree=False):
    paths, allowlist = ((), set()) if history else disclosure_config(directory, current_tree)
    blobs, violations = collect(directory, history, current_tree, paths)
    if not blobs:
        return sorted(violations), 0
    sizes = git(directory, "cat-file", "--batch-check=%(objectname) %(objectsize)",
                payload=b"\n".join(blobs) + b"\n")
    for record in sizes.splitlines():
        oid, length = record.split()
        size = int(length)
        sources = not history and any(identifier_source(name) for name in blobs[oid])
        with subprocess.Popen(["git", "cat-file", "blob", oid], cwd=directory, stdout=subprocess.PIPE) as process:
            # Keep the original prefix checks and stream disclosure shapes
            # across the entire blob without buffering an accidental dump.
            prefix = process.stdout.read(DATA_LIMIT + 1)
            reasons, scanned = scan_disclosure(process.stdout, prefix, allowlist if sources else None)
        if len(prefix) != min(size, DATA_LIMIT + 1) or scanned != size or process.returncode:
            raise RuntimeError("Git could not read the required blob bytes")
        violations.update((oid.decode(), reason) for reason in reasons)
        for name in sorted(blobs[oid]):
            issue = classification(name, prefix, size)
            if issue:
                # Paths can contain names and IDs. A local operator can use the
                # object ID with git rev-list --objects --all to find the file.
                violations.add((oid.decode(), issue))
    return sorted(violations), len(blobs)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--history", action="store_true", help="scan every commit reachable from HEAD")
    mode.add_argument("--current-tree", action="store_true", help="scan the HEAD tree instead of the index")
    args = parser.parse_args()
    failures, count = inspect(ROOT, args.history, args.current_tree)
    for oid, reason in failures:
        print(f"{oid}  {reason}")
    if failures:
        raise SystemExit("Research artifacts found. Locate the listed Git objects privately.")
    print(f"Repository artifact check passed for {count} unique Git blobs.")


if __name__ == "__main__":
    main()
