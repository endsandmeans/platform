"""Verify cold homepage and formation ledger requests during a synthetic rebuild."""

from concurrent.futures import ThreadPoolExecutor
from contextlib import contextmanager
import json
import os
import shutil
import signal
import socket
import subprocess
import sys
from threading import Barrier
from time import monotonic, sleep
from urllib.parse import parse_qs, urlsplit

from scripts.build_watch import compiler_revision, directory
from scripts.db import psql, writer
from scripts.volume import (
    WORK, check_homepage_payment_citations, homepage_fixture_chains,
    homepage_pattern_counts, owned_database, server_ready, verify_volume_counts,
)
from tests.http_flow import Page
from tests.test_suppression import decision


FORMATION = "/methodology?metric=recent_formation&metric_version=1"
RELEASED_COUNTS = {
    "single_source_committee": 10001, "recent_formation": 1, "post_election_disclosure": 1,
    "multi_step_chain": 1, "pass_through_spending": 1,
}
WITHDRAWN_COUNTS = RELEASED_COUNTS | {"multi_step_chain": 0, "pass_through_spending": 0}


@contextmanager
def subprocess_log(command, environment, log, termination=signal.SIGTERM):
    with log.open("w") as output:
        child = subprocess.Popen(command, env=environment, stdout=output, stderr=output, start_new_session=True)
        try:
            yield child
        finally:
            if child.poll() is None:
                os.killpg(child.pid, termination)
                child.wait(timeout=20)


@contextmanager
def cold_reader(db, log):
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        port = sock.getsockname()[1]
    base = f"http://127.0.0.1:{port}"
    command = [sys.executable, "-c", 'from scripts.db import serve; serve("demo", "start")']
    with subprocess_log(command, os.environ | {"PORT": str(port), "PGDATABASE": db}, log) as server:
        server_ready(base, server)
        yield base


def compiler_comparison_active(db, application):
    with writer(db) as connection:
        return connection.execute("""
            SELECT EXISTS(SELECT FROM pg_stat_activity
                WHERE datname=current_database() AND application_name=%s AND state='active'
                  AND ltrim(query) LIKE 'FETCH FORWARD 128 FROM "watch_attributes"%%')
        """, (application,)).fetchone()[0]


def measure_pair(base):
    ready = Barrier(2, timeout=10)

    def request(path):
        ready.wait()
        started = monotonic()
        page = Page(base + path, True)
        return page, round(monotonic() - started, 3)

    with ThreadPoolExecutor(2) as readers:
        home = readers.submit(request, "/")
        ledger = readers.submit(request, FORMATION)
        return home.result(), ledger.result()


def verify_pair(base, db, pair, counts, claims, formation):
    (home, home_seconds), (ledger, ledger_seconds) = pair
    observed_counts = homepage_pattern_counts(home)
    observed_claims = [urlsplit(href).path.rsplit("/", 1)[1]
                       for href in home.controls.get("inspect-public-chain-payment", [])]
    print("Homepage", home_seconds, "seconds", observed_counts, len(observed_claims), "ranked payments",
          "formation ledger", ledger_seconds, "seconds", flush=True)
    assert observed_counts == counts and observed_claims == claims
    assert len(home.data_versions) == 1 and home.data_versions == ledger.data_versions
    organization, attribute, register, registration_locator, payment, filing, payment_locator = formation
    organization_href, = ledger.controls["open-pattern-organization"]
    assert urlsplit(organization_href).path == f"/entity/{organization}"
    citations = {urlsplit(href) for href in ledger.controls["inspect-value-source"]}
    register_cite, = [url for url in citations if url.path == f"/source/{register}" and url.fragment]
    payment_cite, = [url for url in citations if url.path == f"/source/{filing}"
                     and parse_qs(url.query).get("assertion") == [payment]]
    registration = Page(base + register_cite._replace(fragment="").geturl(), True)
    assert register_cite.fragment == f"attribute-entry-{attribute}" and register_cite.fragment in registration.anchors
    assert registration_locator in registration.parts
    assert payment_locator in Page(base + payment_cite.geturl(), True).parts
    check_homepage_payment_citations(base, db, home, claims)
    return next(iter(home.data_versions))


def fixture_citations(db):
    with writer(db) as connection:
        connection.execute("SET TRANSACTION READ ONLY")
        payments = connection.execute("""
            SELECT a.id::text,a.source_id::text,a.locator FROM core.transfer t
            JOIN core.assertion a ON (a.dataset,a.id)=(t.dataset,t.assertion_id)
            WHERE t.dataset='synthetic' AND t.namespace='volume-fixture' AND t.transaction_key IN ('999998','999999')
            ORDER BY t.transaction_key
        """).fetchall()
        formed, = connection.execute("""
            SELECT entity_id::text,
                core.attribute_reference(entity_id,attribute,series,source_id,locator)::text,
                source_id::text,locator FROM core.entity_attribute
            WHERE dataset='synthetic' AND attribute='registration_detail' AND series='formation'
        """).fetchall()
    first_outgoing, coded = payments
    return formed + first_outgoing, coded


def measure_rebuild(db, logs, check_reader, *, publish):
    application = logs.name
    command = [sys.executable, "-u", "-m", "scripts.build_watch"]
    environment = os.environ | {"PGDATABASE": db, "PGAPPNAME": application}
    state = "released" if publish else "withdrawn"
    started = monotonic()
    with subprocess_log(command, environment, logs / f"{state}-compiler.log", signal.SIGINT) as compiler:
        with cold_reader(db, logs / f"{state}-reader.log") as base:
            while not compiler_comparison_active(db, application):
                if compiler.poll() is not None or monotonic() - started > 600:
                    raise RuntimeError(f"The compiler comparison did not start. See {logs}")
                sleep(0.4)
            pair = measure_pair(base)
            assert compiler_comparison_active(db, application), "Comparison ended before both timed requests finished"
            edition = check_reader(base, pair)
        if publish and compiler.wait(timeout=1100) != 0:
            raise RuntimeError(f"Released edition compilation failed. See {logs}")
    print(state, "rebuild", round(monotonic() - started, 3), "seconds",
          "published" if publish else "stopped after recording the overlap", flush=True)
    return edition


def verify_overlap(db):
    logs = WORK / f"homepage-overlap-{os.getpid()}"
    logs.mkdir()
    available = shutil.disk_usage(WORK).free
    if available < 13_000_000_000:
        raise RuntimeError(f"Volume needs at least 13 GB available for the rebuild, found {available} bytes")

    formation, (claim, source, locator) = fixture_citations(db)
    released_claims = [claim for pair in homepage_fixture_chains(db) for claim in pair]
    withdrawn_claims = [claim for pair in homepage_fixture_chains(db, claim) for claim in pair]
    assert len(released_claims) == len(withdrawn_claims) == 4 and claim in released_claims and claim not in withdrawn_claims
    coded_filing = f"/source/{source}?assertion={claim}"

    def withdrawn_reader(base, pair):
        assert locator not in Page(base + coded_filing, True).parts
        return verify_pair(base, db, pair, WITHDRAWN_COUNTS, withdrawn_claims, formation)

    def released_reader(base, pair):
        assert locator in Page(base + coded_filing, True).parts
        return verify_pair(base, db, pair, RELEASED_COUNTS, released_claims, formation)

    psql(decision("assertion", claim), db)
    try:
        withdrawn_edition = measure_rebuild(db, logs, withdrawn_reader, publish=False)
    finally:
        psql(decision("assertion", claim, "release"), db)

    released_edition = measure_rebuild(db, logs, released_reader, publish=True)
    assert released_edition != withdrawn_edition
    receipt = json.loads((directory(db) / "current.json").read_text())
    assert receipt["edition"] == released_edition and receipt["compiler"] == compiler_revision()
    with writer(db) as connection:
        assert connection.execute("SELECT api.watch_snapshot_current(%s,%s)",
                                  (receipt["instance"], receipt["snapshot"])).fetchone() == (True,)
    with cold_reader(db, logs / "published-reader.log") as base:
        assert verify_pair(base, db, measure_pair(base), RELEASED_COUNTS, released_claims, formation) == released_edition
        assert locator in Page(base + coded_filing, True).parts


if __name__ == "__main__":
    database = owned_database()
    verify_volume_counts(database, "homepage-mixed")
    verify_overlap(database)
