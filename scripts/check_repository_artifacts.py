"""Check Git objects without writing their contents or filenames into public logs."""
import argparse
from collections import defaultdict
from pathlib import Path, PurePosixPath
import re
import subprocess

ROOT = Path(__file__).resolve().parents[1]
DATA_LIMIT = 64 * 1024
# Files with structured data outside the fictional fixtures must have a known
# project purpose. The dependency lock is generated metadata with its own shape.
CONFIG = {
    "package.json", "apps/web/tsconfig.json", "compose.yaml", ".github/dependabot.yml",
    "requirements.txt", "requirements-checks.txt",
    "governance/watch-index-v1.json", "governance/ntee-focus-v1.json",
    "governance/explorer-wording.json", "governance/api-v1.json", "governance/computation.json", "governance/public-wording.json", "governance/dependency-licenses.json",
    "ingestion/fec_transfers_manifest.json", "ingestion/manifests.json",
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


def collect(directory, history):
    blobs = defaultdict(set)
    if history:
        commits = git(directory, "rev-list", "HEAD").decode().splitlines()
        records = (git(directory, "ls-tree", "-rz", commit) for commit in commits)
    else:
        records = [git(directory, "ls-files", "--stage", "-z")]
    for tree in records:
        for row in tree.split(b"\0"):
            if not row:
                continue
            header, raw_name = row.split(b"\t", 1)
            mode, second, third = header.split()
            if mode == b"160000":
                continue  # A gitlink contains a commit reference, not repository data.
            oid = third if history else second
            blobs[oid].add(raw_name.decode("utf-8", errors="surrogateescape"))
    return blobs


def inspect(directory, history):
    blobs = collect(directory, history)
    if not blobs:
        return [], 0
    sizes = git(directory, "cat-file", "--batch-check=%(objectname) %(objectsize)",
                payload=b"\n".join(blobs) + b"\n")
    violations = []
    for record in sizes.splitlines():
        oid, length = record.split()
        # Reading a bounded prefix avoids loading a complete accidental dump.
        with subprocess.Popen(["git", "cat-file", "blob", oid], cwd=directory, stdout=subprocess.PIPE) as process:
            prefix = process.stdout.read(DATA_LIMIT + 1)
            process.stdout.close()
        if len(prefix) != min(int(length), DATA_LIMIT + 1) or (int(length) <= DATA_LIMIT and process.returncode):
            raise RuntimeError("Git could not read the required blob bytes")
        for name in sorted(blobs[oid]):
            issue = classification(name, prefix, int(length))
            if issue:
                # Paths can contain names and IDs. A local operator can use the
                # object ID with git rev-list --objects --all to find the file.
                violations.append((oid.decode(), issue))
    return sorted(set(violations)), len(blobs)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--history", action="store_true", help="scan every commit reachable from HEAD")
    args = parser.parse_args()
    failures, count = inspect(ROOT, args.history)
    for oid, reason in failures:
        print(f"{oid}  {reason}")
    if failures:
        raise SystemExit("Research artifacts found. Locate the listed Git objects privately.")
    print(f"Repository artifact check passed for {count} unique Git blobs.")


if __name__ == "__main__":
    main()
