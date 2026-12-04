"""Rebuild and time four production HTTP routes against a disposable synthetic database."""

import argparse
import hashlib
import json
import os
import re
import signal
import socket
import subprocess
import sys
import time
from urllib.error import HTTPError, URLError
from urllib.request import urlopen
from uuid import UUID, uuid4

from ingestion.staging import copy_batch
from scripts.db import writer, ROOT, login, migrate, psql
from tests.http_flow import Page

WORK = ROOT / ".scratch/volume"
STATE = WORK / "database"
FIXTURES = ROOT / "tests/fixtures/volume"
FOCUS = str(
    UUID(hashlib.md5(b"volume-organization-42", usedforsecurity=False).hexdigest())
)
NAME = "Volume organization 000042"
CASES = (
    ("homepage", "/", 3, "/evidence/"),
    ("entity", f"/entity/{FOCUS}", 2, "/network?"),
    ("search", "/search?q=Volume%20organization%20000042", 2, f"/entity/{FOCUS}"),
    ("depth-two", f"/network?focus={FOCUS}&depth=2", 2, "/evidence/"),
)


def owned_database():
    db = STATE.read_text().strip()
    if not re.fullmatch(r"em_volume_[0-9a-f]{32}", db):
        raise ValueError("Invalid volume database receipt")
    return db


def cleanup():
    db = owned_database()
    psql("DROP DATABASE IF EXISTS " + db, "postgres")
    STATE.unlink()


def prepare():
    WORK.mkdir(parents=True, exist_ok=True)
    login("demo")
    db = "em_volume_" + uuid4().hex
    with STATE.open("x") as receipt:
        receipt.write(db)
    try:
        psql("CREATE DATABASE " + db, "postgres")
    except BaseException:
        STATE.unlink()
        raise
    try:
        migrate(db)
        psql((FIXTURES / "organizations.sql").read_text(), db)
        for first in range(1, 1_000_001, 25_000):
            last = first + 24_999
            with writer(db) as connection:
                copy_batch(
                    connection,
                    {"range": [{"first": first, "last": last}]},
                    FIXTURES / "transfers.sql",
                )
            print(f"Generated {last:,} of 1,000,000 transfers", flush=True)
        psql("ANALYZE", db)
        counts = psql(
            """SELECT (SELECT count(*) FROM core.entity),(SELECT count(*) FROM core.source_record),
            (SELECT count(*) FROM core.assertion),(SELECT count(*) FROM core.transfer),
            (SELECT count(*) FROM core.claim_review WHERE decision='accept' AND assertion_id IS NOT NULL)""",
            db,
        ).stdout.strip()
        if counts != "20000|120000|1000000|1000000|1000000":
            raise RuntimeError("Unexpected synthetic corpus counts: " + counts)
        print(counts, flush=True)
    except BaseException:
        cleanup()
        raise


def server_ready(base, server):
    for _ in range(100):
        if server.poll() is not None:
            raise RuntimeError("Volume server exited")
        try:
            urlopen(base + "/volume-readiness-probe", timeout=2).close()
        except HTTPError as error:
            if error.code == 404:
                return
            raise
        except URLError:
            time.sleep(0.2)
    raise RuntimeError("Volume server did not start")


def timed_case(base, title, path, budget, target):
    attempts = []
    for _ in range(4):
        start = time.monotonic()
        try:
            page = Page(base + path, True)
            if not any(link.startswith(target) for link in page.links):
                raise ValueError("Expected result link missing")
            if title in {"entity", "search"} and NAME not in page.text:
                raise ValueError("Expected organization name missing")
            error = None
        except (OSError, HTTPError, AssertionError, ValueError) as exc:
            error = type(exc).__name__ + ": " + str(exc)
        attempts.append({"seconds": round(time.monotonic() - start, 3), "error": error})
        print(title, attempts[-1], flush=True)
    return {
        "budget_seconds": budget,
        "warmup": attempts[0],
        "timed": attempts[1:],
        "pass": all(
            a["error"] is None and a["seconds"] <= budget for a in attempts[1:]
        ),
    }


def measure(*, verify_reader=None):
    db = owned_database()
    size = psql(
        """SELECT json_build_object('database_bytes',pg_database_size(current_database()),
        'raw_field_bytes',(SELECT sum(pg_column_size(original)) FROM core.source_record),'core_tables',
        json_object_agg(relname,json_build_object('table_bytes',pg_table_size(relid),'index_bytes',pg_indexes_size(relid))))
        FROM pg_stat_user_tables WHERE schemaname='core'""",
        db,
    )
    report = {"storage": json.loads(size.stdout), "routes": {}}
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        port = sock.getsockname()[1]
    base = f"http://127.0.0.1:{port}"
    report_path = WORK / f"measurement-{time.time_ns()}.json"
    with (WORK / "server.log").open("w") as log:
        server = subprocess.Popen(
            [
                sys.executable,
                "-c",
                'from scripts.db import serve; serve("demo","start")',
            ],
            env={**os.environ, "PORT": str(port), "PGDATABASE": db},
            start_new_session=True,
            stdout=log,
            stderr=log,
        )
        try:
            server_ready(base, server)
            for title, path, budget, target in CASES:
                report["routes"][title] = timed_case(base, title, path, budget, target)
                report_path.write_text(json.dumps(report, indent=2))
            if verify_reader is not None:
                verify_reader(base)
        finally:
            if server.poll() is None:
                os.killpg(server.pid, signal.SIGTERM)
                server.wait(timeout=10)
    return all(r["pass"] for r in report["routes"].values())


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("action", choices=["prepare", "measure", "cleanup", "run"])
    action = parser.parse_args().action
    if action == "cleanup":
        cleanup()
    elif action == "prepare":
        prepare()
    elif action == "measure":
        sys.exit(0 if measure() else 1)
    else:
        prepare()
        try:
            sys.exit(0 if measure() else 1)
        finally:
            cleanup()
