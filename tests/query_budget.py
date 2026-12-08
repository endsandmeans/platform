"""Enforce database statement budgets through the built demo reader."""

from pathlib import Path
from shutil import rmtree
from socket import socket
import os
import subprocess
from tempfile import TemporaryDirectory
from uuid import uuid4

from scripts.build_watch import build, directory
from scripts.db import ROOT, load_demo, migrate, psql, reader_environment, start
from scripts.volume import server_ready
from tests.http_flow import Page
from tests.test_data import uid


# Count transactions, redirects and reader startup in addition to data reads.
BUDGETS = (
    ("homepage", "/", 44, "open-public-research-records"),
    ("profile", f"/entity/{uid(2)}", 78, "inspect-value-source"),
    ("search", "/search?q=Organization", 46, "open-search-result"),
    ("network", f"/network?focus={uid(2)}&depth=2", 51, "inspect-value-source"),
    ("evidence", f"/evidence/{uid(202)}", 43, "inspect-value-source"),
)


def verify(db, work):
    count = work / "query-count"
    count.write_bytes(b"")
    with socket() as sock:
        sock.bind(("127.0.0.1", 0))
        port = sock.getsockname()[1]
    env = reader_environment("demo") | {
        "PORT": str(port), "PGDATABASE": db, "EM_WATCH_DIRECTORY": str(directory(db)),
        "EM_TEST_QUERY_COUNT": str(count),
    }
    with (work / "server.log").open("w") as log, subprocess.Popen([
        "node", "--require", "./tests/query-count.cjs", "--require", "./scripts/watch-transport.cjs",
        "node_modules/next/dist/bin/next", "start", "apps/web", "--hostname", "127.0.0.1",
    ], cwd=ROOT, env=env, stdout=log, stderr=log) as server:
        try:
            base = f"http://127.0.0.1:{port}"
            server_ready(base, server)
            for name, route, budget, control in BUDGETS:
                samples = []
                for _ in range(2):
                    before = count.stat().st_size
                    page = Page(base + route, True)
                    assert page.data_versions and page.controls.get(control), f"{name} lost its edition or {control}"
                    samples.append(count.stat().st_size - before)
                print(f"{name}: {samples} database statements, budget {budget}", flush=True)
                assert 0 < min(samples) and max(samples) <= budget, f"{name} exceeded its statement budget"
        finally:
            if server.poll() is None:
                server.terminate()


def main():
    start()
    scratch = ROOT / ".scratch"
    scratch.mkdir(exist_ok=True)
    db = "em_test_query_budget_" + uuid4().hex
    psql("CREATE DATABASE " + db, "postgres")
    try:
        migrate(db)
        load_demo(db)
        psql("ANALYZE", db)
        build(db)
        with TemporaryDirectory(prefix="query-budget-", dir=scratch) as directory_name:
            verify(db, Path(directory_name))
    finally:
        psql("DROP DATABASE " + db, "postgres")
        rmtree(directory(db), ignore_errors=True)


if __name__ == "__main__":
    main()
