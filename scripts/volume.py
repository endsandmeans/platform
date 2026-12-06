"""Rebuild and time production HTTP routes against a disposable synthetic database."""

import argparse
from concurrent.futures import ThreadPoolExecutor
from decimal import Decimal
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
from urllib.request import Request, urlopen
from urllib.parse import parse_qs, urlsplit
from xml.etree import ElementTree as ET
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
    ("research-register", "/?view=research", 3, "/evidence/"),
    ("entity", f"/entity/{FOCUS}", 2, "/network?"),
    ("funding-tree", f"/funding-tree/{FOCUS}", 3, "/source/"),
    ("search", "/search?q=Volume%20organization%20000042", 2, f"/entity/{FOCUS}"),
    ("depth-two", f"/network?focus={FOCUS}&depth=2", 2, "/evidence/"),
)

RACE = str(UUID(hashlib.md5(b"volume-contest", usedforsecurity=False).hexdigest()))
CONTEST_CASES = (
    ("contest-selector", "/races?state=VT&district=00", 2, "/races?contest="),
    ("contest-spending", "/races?contest=" + RACE, 3, "/funding-tree/"),
)
FEED_CASES = (
    ("organization-feed", "/api/v1/watch?organization=" + FOCUS, 2),
    ("race-feed", "/api/v1/watch?race=" + RACE, 2),
    ("filter-feed", "/api/v1/watch?category=funds&from=2024-01-01", 2),
    ("filter-day-feed", "/api/v1/watch?category=funds&from=2024-06-12&to=2024-06-12", 2),
)


def verify_filter_filing(db, path, tree, namespaces):
    """Compare a displayed filing line and both financial rows to the input records."""
    filters = parse_qs(urlsplit(path).query)
    if "category" not in filters:
        return
    entry = tree.find("a:entry", namespaces)
    href = urlsplit(entry.find("a:link", namespaces).get("href"))
    source = href.path.split("/")[-1]
    assertion = parse_qs(href.query)["assertion"][0]
    xhtml = "{http://www.w3.org/1999/xhtml}"
    contents = list(entry.find("a:summary", namespaces)[0])
    labels = json.loads((ROOT / "governance/explorer-wording.json").read_text())["organizationAttributeLabels"]
    first, last = (filters.get(key, [None])[0] for key in ("from","to"))
    with writer(db) as connection:
        filing = connection.execute("""
            SELECT a.locator,s.original->'lines',t.amount,t.currency,t.booked_on FROM core.assertion a
            JOIN core.source_record s ON (s.dataset,s.id)=(a.dataset,a.source_id)
            JOIN core.transfer t ON (t.dataset,t.assertion_id)=(a.dataset,a.id)
            WHERE a.dataset='synthetic' AND a.id=%s AND s.id=%s
        """,(assertion,source)).fetchone()
        if not filing or not re.fullmatch(r"lines\[\d+\]",filing[0]):
            raise ValueError("Displayed assertion has no original filing line")
        line = filing[1][int(filing[0][6:-1])]
        if (Decimal(str(line["amount"])), line["currency"], line["date"]) != (
            filing[2], filing[3], filing[4].isoformat()
        ):
            raise ValueError("The ledger item differs from the cited original filing")
        if (first and line["date"] < first) or (last and line["date"] > last):
            raise ValueError("Displayed filing date is outside the selected scope")
        compared = set()
        for part in contents:
            if part.tag == xhtml + "h3":
                org = urlsplit(part.find(xhtml + "a").get("href")).path.split("/")[-1]
                compared.add(org)
            if part.tag != xhtml + "dl":
                continue
            fields = list(part)
            values = {key.text:(value.text or "").strip() for key,value in zip(fields[::2],fields[1::2])}
            for measure,endpoint in [("spending","subject"),("receipts","object")]:
                # These are fixed input columns of this authored, fully accepted
                # corpus. The control reads the original stored decimal amount.
                total = connection.execute(f"""
                    SELECT sum(t.amount) FROM core.assertion a JOIN core.transfer t
                      ON (t.dataset,t.assertion_id)=(a.dataset,a.id)
                    WHERE a.dataset='synthetic' AND a.{endpoint}=%s AND t.currency='USD'
                      AND (%s::date IS NULL OR t.booked_on>=%s) AND (%s::date IS NULL OR t.booked_on<=%s)
                """,(org,first,first,last,last)).fetchone()[0]
                number = re.match(r"([0-9,.-]+) USD",values[labels[measure]])
                if (Decimal(number[1].replace(",","")) if number else None) != total:
                    raise ValueError(f"Scoped {measure} differs from the original ledger")
        if compared != {line["payer"],line["payee"]}:
            raise ValueError("Feed attributes differ from the two filed organizations")


def verify_contest_invalidation(base, db):
    """Verify race receipts and filing links with the compiled edition invalidated."""
    from tests.test_suppression import decision

    psql("INSERT INTO core.entity_source SELECT * FROM core.entity_source WHERE false", db)

    def verify(excluded=None):
        start = time.monotonic()
        page = Page(base + "/races?contest=" + RACE, True)
        elapsed = round(time.monotonic()-start,3)
        assert "21.25 USD" in page.text and "VOL-01" in page.text
        assert any(urlsplit(href).fragment == "contest-filing" for href in page.controls["inspect-value-source"])
        assert "Calculation unavailable" not in page.text and "CommitteeReceiptTrace" in page.components
        with writer(db) as connection:
            expected = connection.execute("""
                SELECT a.id::text,a.source_id::text,a.locator,e.name,t.currency,
                    round(100*t.amount/sum(t.amount) OVER (PARTITION BY t.currency),4)
                FROM core.assertion a JOIN core.transfer t ON (t.dataset,t.assertion_id)=(a.dataset,a.id)
                JOIN core.entity e ON (e.dataset,e.id)=(a.dataset,a.subject)
                WHERE a.dataset='synthetic' AND a.object=%s AND a.id IS DISTINCT FROM %s::uuid
                ORDER BY a.subject LIMIT 8
            """,(FOCUS,excluded)).fetchall()
        citations = {parse_qs(urlsplit(href).query)["assertion"][0]:href
                     for href in page.controls["inspect-value-source"] if "assertion=" in href}
        assert len(expected) == 8 and set(citations) == {row[0] for row in expected}
        for claim,source,_,payer,currency,share in expected:
            assert urlsplit(citations[claim]).path == "/source/" + source
            assert f"{share}% of its {currency} receipts from {payer}" in page.text
        claim,_,locator,*_ = expected[0]
        assert locator in Page(base+citations[claim],True).parts
        print("Current contest", "after receipt withdrawal" if excluded else "without a current index",
              "USD 21.25, VOL-01, eight receipt shares and citations verified in",elapsed,"seconds",flush=True)
        return claim, page.data_versions

    withdrawn, old_versions = verify()
    psql(decision("assertion",withdrawn),db)
    try:
        _, new_versions = verify(withdrawn)
        assert new_versions != old_versions
    finally:
        psql(decision("assertion",withdrawn,"release"),db)


def timed_feed(base, path, budget, db=None):
    attempts = []
    ns = {"a": "http://www.w3.org/2005/Atom", "em": "urn:endsandmeans:watch:v1"}
    for _ in range(4):
        start = time.monotonic()
        try:
            with urlopen(base + path, timeout=15) as response:
                body = response.read()
                seconds = time.monotonic() - start
                tag = response.headers["ETag"]
            tree = ET.fromstring(body)
            entries = tree.findall("a:entry", ns)
            if not tag or tree.find("em:edition", ns) is None or not entries:
                raise ValueError("Missing edition, ETag or filing")
            if not all(e.find("a:link", ns).get("href").startswith("/source/") for e in entries):
                raise ValueError("Missing filing link")
            if db and not attempts:
                verify_filter_filing(db,path,tree,ns)
            if "organization=" in path and NAME.encode() not in body:
                raise ValueError("Expected organization missing")
            try:
                with urlopen(Request(base + path, headers={"If-None-Match": tag}), timeout=15):
                    raise ValueError("Missing conditional response")
            except HTTPError as response:
                if response.code != 304:
                    raise
            error = None
        except (OSError, HTTPError, ValueError, ET.ParseError) as exc:
            seconds = time.monotonic() - start
            error = str(exc)
        attempts.append({"seconds": round(seconds, 3), "error": error})
        print(path, attempts[-1], flush=True)
    return {"budget_seconds": budget, "warmup": attempts[0], "timed": attempts[1:],
            "pass": attempts[0]["error"] is None and all(a["error"] is None and a["seconds"] <= budget for a in attempts[1:])}


def owned_database():
    db = STATE.read_text().strip()
    if not re.fullmatch(r"em_volume_[0-9a-f]{32}", db):
        raise ValueError("Invalid volume database receipt")
    return db


def cleanup():
    db = owned_database()
    psql("DROP DATABASE IF EXISTS " + db, "postgres")
    from scripts.build_watch import directory
    import shutil
    if directory(db).exists():
        shutil.rmtree(directory(db))
    STATE.unlink()


def verify_volume_counts(db):
    counts = psql(
        """SELECT (SELECT count(*) FROM core.entity),(SELECT count(*) FROM core.source_record),
        (SELECT count(*) FROM core.assertion),(SELECT count(*) FROM core.transfer),
        (SELECT count(*) FROM core.claim_review WHERE decision='accept' AND assertion_id IS NOT NULL)""",
        db,
    ).stdout.strip()
    if counts != "20000|120000|1000000|1000000|1000000":
        raise RuntimeError("Unexpected synthetic corpus counts: " + counts)
    print(counts, flush=True)


def prepare(*, homepage_stress=False):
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
        organizations = (FIXTURES / "organizations.sql").read_text()
        if homepage_stress:
            organizations = "SET endsandmeans.volume_profile='homepage-stress';\n" + organizations
        psql(organizations, db)
        for first in range(1, 1_000_001, 25_000):
            last = first + 24_999
            with writer(db) as connection:
                if homepage_stress:
                    connection.execute("SET LOCAL endsandmeans.volume_profile='homepage-stress'")
                copy_batch(
                    connection,
                    {"range": [{"first": first, "last": last}]},
                    FIXTURES / "transfers.sql",
                )
            print(f"Generated {last:,} of 1,000,000 transfers", flush=True)
        psql("ANALYZE", db)
        verify_volume_counts(db)
    except BaseException:
        cleanup()
        raise


def server_ready(base, server):
    for _ in range(100):
        if server.poll() is not None:
            raise RuntimeError("Volume server exited")
        try:
            endpoint = urlsplit(base)
            with socket.create_connection((endpoint.hostname, endpoint.port), timeout=2):
                return
        except OSError:
            time.sleep(0.2)
    raise RuntimeError("Volume server did not start")


def homepage_fixture_chains(db, excluded=None):
    """Reconcile the authored one-currency fixture directly to its original transfers."""
    with writer(db) as connection:
        return connection.execute("""
            WITH funds AS MATERIALIZED (
                SELECT a.id,a.subject,a.object AS payee,t.amount,t.booked_on
                FROM core.assertion a JOIN core.transfer t
                  ON (t.dataset,t.assertion_id)=(a.dataset,a.id)
                WHERE a.dataset='synthetic' AND t.namespace='volume-fixture'
                  AND a.subject<>a.object AND a.id IS DISTINCT FROM %s::uuid
            ), first_receipt AS (
                SELECT DISTINCT ON (payee,subject) id,subject,payee,booked_on FROM funds
                ORDER BY payee,subject,booked_on,id
            ), earliest AS (
                SELECT *,row_number() OVER (PARTITION BY payee ORDER BY booked_on,id) AS rank
                FROM first_receipt
            ), pairs AS MATERIALIZED (
                SELECT DISTINCT ON (p.id) r.id AS incoming,p.id AS outgoing,p.amount,p.booked_on
                FROM funds p JOIN earliest r ON r.payee=p.subject AND r.subject<>p.payee
                  AND r.booked_on<=p.booked_on AND r.rank<=2
                ORDER BY p.id,r.rank
            )
            SELECT incoming::text,outgoing::text FROM pairs
            WHERE booked_on>(SELECT max(booked_on)-365 FROM pairs)
            ORDER BY amount DESC,booked_on DESC,outgoing LIMIT 2
        """, (excluded,)).fetchall()


def check_homepage_payment_citations(base, db, page, expected):
    with writer(db) as connection:
        citations = connection.execute("""
            SELECT id::text,source_id::text,locator FROM core.assertion
            WHERE dataset='synthetic' AND id=ANY(%s::uuid[])
        """, (expected,)).fetchall()
    assert len(citations) == len(set(expected))
    for claim, source, locator in citations:
        url = next(link for link in page.controls["inspect-chain-token"]
                   if urlsplit(link).path == "/source/" + source
                   and parse_qs(urlsplit(link).query).get("assertion") == [claim])
        assert locator in Page(base + url, True).parts


def verify_homepage_stress(base, db):
    from psycopg.errors import QueryCanceled
    from scripts.build_watch import directory

    assert not (directory(db) / "current.json").exists(), "Stress checks require a live-only fixture"
    expected = homepage_fixture_chains(db)
    assert len(expected) == 2
    assert {outgoing for _, outgoing in expected} == {
        str(UUID(hashlib.md5(f"volume-claim-{n}".encode(), usedforsecurity=False).hexdigest()))
        for n in (500_000, 1_000_000)
    }
    catalog = json.loads((ROOT / "apps/web/ui/metric-registry.json").read_text())
    results = {}
    with writer(db) as connection:
        expected_organizations = [row[0] for row in connection.execute("""
            SELECT a.object::text FROM core.entity_attribute c JOIN core.assertion a
              ON (a.dataset,a.object)=(c.dataset,c.entity_id)
            JOIN core.transfer t ON (t.dataset,t.assertion_id)=(a.dataset,a.id)
            WHERE c.dataset='synthetic' AND c.series='organization_class' AND c.value='committee'
              AND t.namespace='volume-fixture'
            GROUP BY a.object HAVING count(DISTINCT a.subject)=1 AND min(t.amount)>0
            ORDER BY a.object
        """).fetchall()]
        expected_count = len(expected_organizations)
        assert expected_count == 9999
        candidates_ahead, = connection.execute("""
            WITH first_qualifying AS (
                SELECT booked_on,assertion_id FROM core.transfer
                WHERE dataset='synthetic' AND assertion_id=ANY(%s::uuid[])
                ORDER BY booked_on DESC,assertion_id LIMIT 1
            )
            SELECT count(*) FROM core.transfer t CROSS JOIN first_qualifying f
            WHERE t.dataset='synthetic' AND t.currency='USD' AND t.amount>0
              AND (t.booked_on>f.booked_on OR (t.booked_on=f.booked_on AND t.assertion_id<f.assertion_id))
        """, ([outgoing for _, outgoing in expected],)).fetchone()
        results["raw_candidates_before_latest_pair"] = candidates_ahead
        print("Stress fixture verified", len(expected), "payment pairs and", expected_count, "qualifying organizations", flush=True)
        connection.execute("SET LOCAL ROLE em_demo_reader")
        connection.execute("SET LOCAL statement_timeout='5s'")
        connection.execute("SET LOCAL jit=off")

        for name, read in (
            ("chains", lambda: connection.execute("""SELECT incoming::text,outgoing::text
                FROM api.public_entry_live_chain() ORDER BY currency,chain_rank""").fetchall()),
            ("pattern_eligibility", lambda: connection.execute("SELECT api.public_mechanisms_possible()").fetchall()),
            ("patterns", lambda: connection.execute("""SELECT api.public_single_source_population(%s)""",
                (catalog["single_source_committee"]["1"]["parameters"]["minimumPercent"],)).fetchall()),
        ):
            started = time.monotonic()
            try:
                with connection.transaction():
                    rows = read()
            except QueryCanceled as error:
                results[name] = {"seconds": round(time.monotonic() - started, 3), "sqlstate": error.sqlstate}
            else:
                if name == "pattern_eligibility":
                    assert rows == [(True,)]
                elif name == "chains":
                    assert rows == expected
                else:
                    measured = [str(org) for org in rows[0][0]]
                    assert measured == expected_organizations
                amount = expected_count if name == "patterns" else len(rows)
                results[name] = {"seconds": round(time.monotonic() - started, 3), "rows": amount}
            print("Stress", name, results[name], flush=True)
    started = time.monotonic()
    page = Page(base + "/", True)
    seconds = round(time.monotonic() - started, 3)
    links = [urlsplit(link).path.rsplit("/", 1)[1] for link in page.controls.get("inspect-public-chain-payment", [])]
    patterns = page.controls.get("open-public-pattern-records", [])
    expected_links = [claim for pair in expected for claim in pair]
    suffix = json.loads((ROOT / "governance/explorer-wording.json").read_text())["organizationsInScope"]
    counts = [int(count.replace(",", "")) for count in re.findall(r"([0-9,]+)" + re.escape(suffix), page.text)]
    assert not links or links == expected_links
    assert not patterns or (len(patterns) == 5 and counts == [expected_count, 0, 0, 0, 0])
    unavailable = page.parts.count("Calculation unavailable")
    assert unavailable == int(not links) + int(not patterns)
    assert "open-contest" in page.controls and "open-public-research-records" in page.controls
    if links:
        check_homepage_payment_citations(base, db, page, expected_links)
    if patterns:
        ledger_link = patterns[0]
        assert parse_qs(urlsplit(ledger_link).query)["metric"] == ["single_source_committee"]
        started = time.monotonic()
        ledger = Page(base + ledger_link, True)
        ledger_seconds = round(time.monotonic() - started, 3)
        assert "PatternLedger" in ledger.components
        organizations = [urlsplit(link).path.rsplit("/", 1)[1]
                         for link in ledger.controls["open-pattern-organization"]]
        assert organizations == expected_organizations[:25]
        assert ledger.controls["next-pattern-organizations"]
        cite = next(link for link in ledger.controls["inspect-value-source"]
                    if parse_qs(urlsplit(link).query).get("assertion"))
        source = urlsplit(cite).path.rsplit("/", 1)[1]
        claim = parse_qs(urlsplit(cite).query)["assertion"][0]
        with writer(db) as connection:
            locator, = connection.execute("""SELECT locator FROM core.assertion
                WHERE dataset='synthetic' AND source_id=%s AND id=%s""", (source, claim)).fetchone()
        assert locator in Page(base + cite, True).parts
        results["pattern_ledger"] = {"seconds": ledger_seconds, "organizations": len(organizations),
                                     "filing_locator_verified": True}
    results["homepage"] = {"seconds": seconds, "payments": len(links), "pattern_counts": counts,
                           "unavailable_sections": unavailable}
    results["pass"] = unavailable == 0 and all(
        "rows" in results[name] for name in ("pattern_eligibility", "chains", "patterns")
    )
    return results


def verify_homepage_withdrawal(base, db):
    from tests.test_suppression import decision

    def check(page, expected):
        payments = page.controls["inspect-public-chain-payment"]
        assert [urlsplit(link).path.rsplit("/", 1)[1] for link in payments] == expected
        patterns = page.controls["open-public-pattern-records"]
        assert len(patterns) == len(set(patterns)) == 5
        wording = json.loads((ROOT / "governance/explorer-wording.json").read_text())
        suffix = wording["organizationsInScope"]
        counts = re.findall(r"[0-9,]+" + re.escape(suffix), page.text)
        assert counts == ["0" + suffix] * 5
        assert "Calculation unavailable" not in page.text
        assert "open-contest" in page.controls and "open-public-research-records" in page.controls
        check_homepage_payment_citations(base, db, page, expected)
        ledger = Page(base + patterns[0], True)
        assert "PatternLedger" in ledger.components and "open-pattern-organization" not in ledger.controls

    def expected_ids(excluded=None):
        pairs = homepage_fixture_chains(db, excluded)
        assert len(pairs) == 2
        return [claim for pair in pairs for claim in pair]

    page = Page(base + "/", True)
    expected = expected_ids()
    check(page, expected)
    withdrawn = expected[-1]
    expected = expected_ids(withdrawn)
    assert withdrawn not in expected
    psql(decision("assertion", withdrawn), db)
    try:
        stale = Page(page.url, True)
        assert "inspect-public-chain-payment" not in stale.controls and withdrawn not in str(stale.controls)

        def read_current(phase, edition=None):
            started = time.monotonic()
            current = Page(base + "/", True)
            elapsed = round(time.monotonic() - started, 3)
            assert current.data_versions and current.data_versions != page.data_versions
            if edition is not None:
                assert edition in current.data_versions
            check(current, expected)
            print("Current homepage", phase, elapsed, "seconds; 4 payments and 5 zero counts", flush=True)
            return elapsed

        live = read_current("before rebuild")
        with ThreadPoolExecutor(max_workers=1) as worker:
            rebuild, started = start_volume_rebuild(worker, db)
            concurrent = read_current("during rebuild")
            assert not rebuild.done(), "Rebuild finished before the live homepage check"
            edition, generated = rebuild.result()
        assert generated
        return {"before_rebuild": live, "during_rebuild": concurrent,
                "rebuild_seconds": round(time.monotonic() - started, 3),
                "replacement_page_seconds": read_current("after republication", edition),
                "expected_payments": len(expected), "stale_edition_refused": True,
                "pattern_counts": [0] * 5, "filing_locators_verified": True}
    finally:
        psql(decision("assertion", withdrawn, "release"), db)


def start_volume_rebuild(worker, db):
    from scripts.build_watch import build, directory

    root = directory(db)
    staging = set(root.glob(".building-*"))
    started = time.monotonic()
    rebuild = worker.submit(build, db)
    while not set(root.glob(".building-*")) - staging:
        if rebuild.done() or time.monotonic() - started > 60:
            raise RuntimeError("Could not observe an active volume rebuild")
        time.sleep(0.2)
    return rebuild, started


def check_funding_tree_page(page, expected):
    citations = {}
    for href in page.controls.get("inspect-value-source", []):
        url = urlsplit(href)
        assertion = parse_qs(url.query).get("assertion", [])
        if len(assertion) == 1 and url.path.startswith("/source/"):
            citations[(assertion[0], url.path)] = href
    expected_pairs = {(claim, "/source/" + source) for claim, source, _ in expected}
    if (not expected_pairs or citations.keys() != expected_pairs or "FundingTree" not in page.components
            or "next-funding-tree-page" not in page.controls):
        raise ValueError("Funding tree does not cite the expected first page of transfers")
    claim, source, locator = expected[0]
    return citations[(claim, "/source/" + source)], locator


def funding_tree_filings(db, *, excluded=None):
    policy = json.loads((ROOT / "apps/web/ui/metric-registry.json").read_text())
    limit = policy["funding_tree_page"]["1"]["parameters"]["pageSize"]
    with writer(db) as connection:
        return connection.execute("""
            SELECT a.id::text,a.source_id::text,a.locator FROM core.assertion a
            JOIN core.transfer t ON (t.dataset,t.assertion_id)=(a.dataset,a.id)
            WHERE a.dataset='synthetic' AND a.subject=%s AND a.id IS DISTINCT FROM %s::uuid
            ORDER BY a.id LIMIT %s""", (FOCUS, excluded, limit)).fetchall()


def verify_funding_tree_withdrawal(base, db):
    from tests.test_suppression import decision

    path = "/funding-tree/" + FOCUS
    page = Page(base + path, True)
    expected = funding_tree_filings(db)
    check_funding_tree_page(page, expected)
    withdrawn = expected[0][0]
    psql(decision("assertion", withdrawn), db)
    try:
        stale = Page(page.url, True)
        assert "FundingTree" not in stale.components and withdrawn not in str(stale.controls)
        expected = funding_tree_filings(db, excluded=withdrawn)
        claim, source, locator = expected[0]
        def read_current(phase):
            results = {}
            for name, url in (("tree", path), ("filing", "/source/" + source + "?assertion=" + claim)):
                started = time.monotonic()
                response = Page(base + url, True)
                assert response.data_versions and response.data_versions != page.data_versions
                assert withdrawn not in str(response.controls)
                if name == "tree":
                    check_funding_tree_page(response, expected)
                else:
                    assert locator in response.parts
                results[name] = round(time.monotonic() - started, 3)
                print("Current", name, phase, results[name], "seconds", flush=True)
            return results

        live = read_current("before rebuild")
        with ThreadPoolExecutor(max_workers=1) as worker:
            rebuild, started = start_volume_rebuild(worker, db)
            concurrent = read_current("during rebuild")
            assert not rebuild.done(), "Rebuild finished before the live read check"
            edition, generated = rebuild.result()
        assert generated
        build_seconds = round(time.monotonic() - started, 3)
        started = time.monotonic()
        current = Page(base + path, True)
        elapsed = round(time.monotonic() - started, 3)
        assert current.data_versions != page.data_versions and edition in current.data_versions
        citation, locator = check_funding_tree_page(current, expected)
        assert withdrawn not in str(current.controls) and locator in Page(base + citation, True).parts
        return {"before_rebuild": live, "during_rebuild": concurrent,
                "replacement_page_seconds": elapsed, "rebuild_seconds": build_seconds,
                "expected_links": len(expected), "stale_edition_refused": True, "filing_locator_verified": True}
    finally:
        psql(decision("assertion", withdrawn, "release"), db)


def timed_case(base, title, path, budget, target, tree_filings=None):
    attempts = []
    for sample in range(4):
        start = time.monotonic()
        try:
            page = Page(base + path, True)
            if not any(link.startswith(target) for link in page.links):
                raise ValueError("Expected result link missing")
            if title == "funding-tree":
                citation, locator = check_funding_tree_page(page, tree_filings)
            if title == "homepage" and (len(page.controls.get("inspect-public-chain-payment", [])) < 2
                                       or len(page.controls.get("open-public-pattern-records", [])) != 5):
                raise ValueError("Missing cited chain or pattern counts on the public homepage")
            if title in {"entity", "search"} and NAME not in page.text:
                raise ValueError("Expected organization name missing")
            error = None
        except (OSError, HTTPError, AssertionError, ValueError) as exc:
            error = type(exc).__name__ + ": " + str(exc)
        attempts.append({"seconds": round(time.monotonic() - start, 3), "error": error})
        if title == "funding-tree" and sample == 0 and error is None:
            try:
                filing = Page(base + citation, True)
                if locator not in filing.parts:
                    raise ValueError("Funding tree citation did not open its filing locator")
            except (OSError, HTTPError, AssertionError, ValueError) as exc:
                attempts[0]["error"] = "Source citation: " + str(exc)
        print(title, attempts[-1], flush=True)
    return {
        "budget_seconds": budget,
        "warmup": attempts[0],
        "timed": attempts[1:],
        "pass": (title != "funding-tree" or attempts[0]["error"] is None) and all(
            a["error"] is None and a["seconds"] <= budget for a in attempts[1:]
        ),
    }


def measure(*, verify_reader=None, feeds_only=False, contests_only=False, homepage_only=False,
            funding_tree_only=False, homepage_stress=False):
    db = owned_database()
    from scripts.build_watch import build, directory
    compiler = None
    if contests_only or homepage_only or homepage_stress:
        verify_volume_counts(db)
    if contests_only or homepage_only:
        build(db)
    if feeds_only or funding_tree_only:
        verify_volume_counts(db)
        start = time.monotonic()
        edition, generated = build(db)
        elapsed = time.monotonic() - start
        root = directory(db)
        receipt = json.loads((root / "current.json").read_text())
        published = root / "-".join(receipt[key] for key in ("instance", "edition", "revision"))
        compiler = {"edition": edition, "generated": generated, "seconds": round(elapsed, 3),
                    "index_bytes": (published / "records.sqlite").stat().st_size}
        for kind in ("organization", "race"):
            files = list((published / kind).glob("*.atom.gz"))
            compiler[kind] = {"files": len(files), "bytes": sum(path.stat().st_size for path in files)}
        print("Feed edition", compiler, flush=True)
    size = psql(
        """SELECT json_build_object('database_bytes',pg_database_size(current_database()),
        'raw_field_bytes',(SELECT sum(pg_column_size(original)) FROM core.source_record),'core_tables',
        json_object_agg(relname,json_build_object('table_bytes',pg_table_size(relid),'index_bytes',pg_indexes_size(relid))))
        FROM pg_stat_user_tables WHERE schemaname='core'""",
        db,
    )
    report = {"storage": json.loads(size.stdout), "routes": {}}
    if compiler:
        report["compiler"] = compiler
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
            route_cases = CONTEST_CASES if contests_only else CASES + CONTEST_CASES
            if homepage_only:
                route_cases = [case for case in CASES if case[0] == "homepage"]
            if funding_tree_only:
                route_cases = [case for case in CASES if case[0] == "funding-tree"]
            for title, path, budget, target in (() if feeds_only or homepage_stress else route_cases):
                filings = funding_tree_filings(db) if title == "funding-tree" else None
                report["routes"][title] = timed_case(base, title, path, budget, target, filings)
                report_path.write_text(json.dumps(report, indent=2))
            for title, path, budget in (FEED_CASES if feeds_only else ()):
                report["routes"][title] = timed_feed(base, path, budget, db)
                report_path.write_text(json.dumps(report, indent=2))
            if homepage_only:
                report["withdrawal"] = verify_homepage_withdrawal(base, db)
                report_path.write_text(json.dumps(report, indent=2))
                print("Homepage after withdrawal", report["withdrawal"], flush=True)
            if homepage_stress:
                report["homepage_stress"] = verify_homepage_stress(base, db)
                report_path.write_text(json.dumps(report, indent=2))
                print("Homepage stress", report["homepage_stress"], flush=True)
                return report["homepage_stress"]["pass"]
            if funding_tree_only and report["routes"]["funding-tree"]["pass"]:
                report["withdrawal"] = verify_funding_tree_withdrawal(base, db)
                report_path.write_text(json.dumps(report, indent=2))
                print("Funding tree after withdrawal", report["withdrawal"], flush=True)
            if contests_only:
                verify_contest_invalidation(base,db)
            if verify_reader is not None:
                verify_reader(base)
        finally:
            if server.poll() is None:
                os.killpg(server.pid, signal.SIGTERM)
                server.wait(timeout=10)
    return all(r["pass"] for r in report["routes"].values())


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("action", choices=["prepare", "measure", "cleanup", "run", "feeds", "contests",
                                          "homepage", "homepage-stress", "funding-tree"])
    parser.add_argument("--homepage-stress", action="store_true", help="prepare the sparse-chain and committee fixture")
    args = parser.parse_args()
    action = args.action
    if args.homepage_stress and action != "prepare":
        parser.error("--homepage-stress is only supported with prepare")
    if action == "cleanup":
        cleanup()
    elif action == "prepare":
        prepare(homepage_stress=args.homepage_stress)
    elif action == "funding-tree":
        sys.exit(0 if measure(funding_tree_only=True) else 1)
    elif action == "homepage":
        sys.exit(0 if measure(homepage_only=True) else 1)
    elif action == "homepage-stress":
        sys.exit(0 if measure(homepage_stress=True) else 1)
    elif action == "contests":
        sys.exit(0 if measure(contests_only=True) else 1)
    elif action == "feeds":
        sys.exit(0 if measure(feeds_only=True) else 1)
    elif action == "measure":
        sys.exit(0 if measure() else 1)
    else:
        prepare()
        try:
            reader_ok = measure()
            feeds_ok = measure(feeds_only=True)
            sys.exit(0 if reader_ok and feeds_ok else 1)
        finally:
            cleanup()
