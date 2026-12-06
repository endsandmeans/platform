"""Reconcile the public homepage independently on the campaign-free paired fixture."""
import json
import sqlite3
from collections import defaultdict
from datetime import timedelta
from urllib.parse import parse_qs, urlsplit

from scripts.build_watch import directory
from scripts.db import psql, writer
from tests.http_flow import Page
from tests.test_suppression import decision


def check_public_home(base, db):
    with writer(db) as connection:
        connection.execute("SET LOCAL ROLE em_demo_reader")
        assert connection.execute("SELECT count(*) FROM api.campaign_declaration").fetchone() == (0,)
        assert connection.execute("SELECT DISTINCT dataset FROM api.source").fetchall() == [("synthetic",)]
        funds = connection.execute("""
            SELECT assertion_id,payer,payee,currency,amount,booked_on
            FROM api.documented_transfer_scope
            WHERE predicate='funds' AND amount>0 AND booked_on IS NOT NULL AND payer<>payee
        """).fetchall()
        locators = {str(i):loc for i,loc in connection.execute("SELECT id,locator FROM api.relationship")}
    by_currency = defaultdict(list)
    for last in funds:
        receipts = [row for row in funds if row[2] == last[1] and row[1] != last[2]
                    and row[3] == last[3] and row[5] <= last[5]]
        if receipts:
            first = min(receipts, key=lambda r: (r[5], r[0]))
            by_currency[last[3]].append((first,last))
    expected = []
    for currency, pairs in sorted(by_currency.items()):
        latest = max(last[5] for _, last in pairs)
        recent = [(a,b) for a,b in pairs if b[5] > latest-timedelta(days=365)]
        expected.extend(sorted(recent, key=lambda pair: (-pair[1][4],-pair[1][5].toordinal(),pair[1][0]))[:2])
    assert expected
    root = directory(db)
    receipt = json.loads((root / "current.json").read_text())
    released = root / "-".join(receipt[key] for key in ("instance","edition","revision"))
    with sqlite3.connect(released / "records.sqlite") as index:
        stored = index.execute("SELECT page FROM public_entry").fetchone()
        assert stored, "Expected a compiled homepage on the all-synthetic paired fixture"
        assert json.loads(stored[0])["counts"]["pass_through_spending"] == "4"
    page = Page(base + "/",True)
    assert {"PublicDiscovery","PublicChainSummary","RaceSelector","MechanismExplainers"} <= page.components
    register = Page(base+page.controls["open-public-research-records"][0],True)
    assert register.controls["inspect-relationship-evidence"]
    links = page.controls["inspect-chain-token"]
    seen = []
    pages = {}
    for link in links:
        target = urlsplit(link)
        if link not in pages:
            pages[link] = Page(base + link,True)
        article = pages[link]
        assertion = parse_qs(target.query).get("assertion")
        if assertion:
            assert locators[assertion[0]] in article.text
        else:
            assert target.fragment and target.fragment in article.anchors, link
        if assertion and (not seen or seen[-1] != assertion[0]):
            seen.append(assertion[0])
    assert seen == [str(step[0]) for pair in expected for step in pair], seen
    payment_links = page.controls["inspect-public-chain-payment"]
    assert [urlsplit(link).path.rsplit("/",1)[1] for link in payment_links] == seen
    for link in dict.fromkeys(payment_links):
        assert "inspect-value-source" in Page(base+link,True).controls
    pattern = next(link for link in page.controls["open-public-pattern-records"]
                   if parse_qs(urlsplit(link).query)["metric"] == ["pass_through_spending"])
    ledger = Page(base + pattern,True)
    assert len(set(ledger.controls["open-pattern-organization"])) == 4
    for link in ledger.controls["inspect-value-source"]:
        target = urlsplit(link)
        if target.fragment:
            assert target.fragment in Page(base+link,True).anchors
    psql("INSERT INTO core.entity_source SELECT * FROM core.entity_source WHERE false",db)
    live = Page(base + "/",True)
    assert live.text == page.text and live.controls == page.controls
    withdrawn = str(expected[0][1][0])
    psql(decision("assertion",withdrawn),db)
    try:
        refreshed = Page(base + "/",True)
        assert all(withdrawn not in href for href in refreshed.controls.get("inspect-chain-token",[]))
    finally:
        psql(decision("assertion",withdrawn,"release"),db)
    print("Campaign-free homepage, linked filing fields, chain ordering, four pattern organizations and withdrawal passed.",flush=True)
