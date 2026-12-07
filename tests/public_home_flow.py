"""Reconcile the public homepage independently on the campaign-free paired fixture."""
import json
import sqlite3
from collections import defaultdict
from datetime import timedelta
from decimal import Decimal
from urllib.parse import parse_qs, urlsplit

from scripts.build_watch import directory
from scripts.db import ROOT, psql, writer
from tests.http_flow import Page
from tests.funding_tree_flow import TreePage
from tests.paired_flow import case_id
from tests.test_suppression import decision


def expected_chains(funds):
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
    return expected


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
        connection.execute("SET LOCAL ROLE em_reader")
        assert connection.execute("SELECT * FROM api.public_entry_live_chain()").fetchall() == []
        assert connection.execute("SELECT * FROM api.public_entry_chain_details(%s::uuid[])",
                                  ([row[0] for row in funds],)).fetchall() == []
        assert connection.execute("SELECT api.public_mechanisms_possible()").fetchone() == (False,)
    expected = expected_chains(funds)
    assert expected
    root = directory(db)
    receipt = json.loads((root / "current.json").read_text())
    released = root / "-".join(receipt[key] for key in ("instance","edition","revision"))
    with sqlite3.connect(released / "records.sqlite") as index:
        stored = index.execute("SELECT page FROM public_entry").fetchone()
        assert stored, "Expected a compiled homepage on the all-synthetic paired fixture"
        assert json.loads(stored[0])["counts"]["pass_through_spending"] == "4"
        assert index.execute("SELECT complete FROM tree_coverage").fetchall() == [(1,)]
        assert index.execute("SELECT count(*) FROM tree_line").fetchone()[0] == len(funds)
        filing_id, key, cited_locator = index.execute("""SELECT f.source,f.fact_key,f.locator FROM filing_fact f
            JOIN basis_only_source b ON b.source=f.source WHERE f.fact_key LIKE 'assertion/%' LIMIT 1""").fetchone()
        with writer(db) as connection:
            connection.execute("SET LOCAL ROLE em_demo_reader")
            expected_clocks = connection.execute("""SELECT fact_key,locator,publisher_filed_at,filing_period,first_published_at
                FROM api.fact_clock WHERE source_id=%s ORDER BY locator,fact_key""", (filing_id,)).fetchall()
        assert index.execute("""SELECT fact_key,locator,filed,period,released FROM filing_fact
            WHERE source=? ORDER BY rowid""",(filing_id,)).fetchall() == [
                (key, locator, filed.isoformat() if filed else None, period, released.isoformat() if released else None)
                for key, locator, filed, period, released in expected_clocks]
    tree_path = base + "/funding-tree/" + case_id("marsh/origin")
    published_tree = TreePage(tree_path)
    assert published_tree.lines and published_tree.controls["inspect-value-source"]
    filing_path = base + "/source/" + filing_id + "?assertion=" + key.removeprefix("assertion/")
    published_filing = Page(filing_path, True)
    assert cited_locator in published_filing.parts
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
    profile_path = base + ledger.controls["open-pattern-organization"][0]
    published_profile = Page(profile_path,True)
    for link in ledger.controls["inspect-value-source"]:
        target = urlsplit(link)
        if target.fragment:
            assert target.fragment in Page(base+link,True).anchors
    psql("INSERT INTO core.entity_source SELECT * FROM core.entity_source WHERE false",db)
    live_profile = Page(profile_path,True)
    assert live_profile.controls["open-mechanism-explainer"] == published_profile.controls["open-mechanism-explainer"]
    assert set(live_profile.controls["inspect-value-source"]) == set(published_profile.controls["inspect-value-source"])
    quartile_label = json.loads((ROOT / "governance/explorer-wording.json").read_text())["peerQuartiles"]

    def peer_ranges(profile):
        return [tuple(Decimal(value.strip().replace(",", "")) for value in part.split("·")[1:])
                for part in profile.parts if part.startswith(quartile_label)]

    ranges = peer_ranges(published_profile)
    assert ranges and peer_ranges(live_profile) == ranges
    live_tree = TreePage(tree_path)
    assert (live_tree.lines, live_tree.text, live_tree.controls) == (
        published_tree.lines, published_tree.text, published_tree.controls)
    live_filing = Page(filing_path, True)
    assert (live_filing.text, live_filing.controls) == (published_filing.text, published_filing.controls)
    live = Page(base + "/",True)
    assert live.text == page.text and live.controls == page.controls
    withdrawn = str(expected[0][1][0])
    payer = next(row[1] for row in funds if str(row[0]) == withdrawn)
    withdrawal_path = base + "/funding-tree/" + str(payer)
    withdrawal_profile = base + "/entity/" + str(payer)

    def payment_link():
        profile = Page(withdrawal_profile,True)
        assert "OrganizationAttributes" in profile.components
        return next((href for href in profile.controls.get("inspect-relationship-evidence", [])
                     if urlsplit(href).path.rsplit("/",1)[-1] == withdrawn), None)

    assert withdrawn in TreePage(withdrawal_path).lines
    citation = payment_link()
    assert citation and locators[withdrawn] in Page(base+citation,True).text
    psql(decision("assertion",withdrawn),db)
    try:
        refreshed = Page(base + "/",True)
        current = expected_chains([row for row in funds if str(row[0]) != withdrawn])
        assert current and current != expected
        assert [urlsplit(link).path.rsplit("/",1)[1]
                for link in refreshed.controls["inspect-public-chain-payment"]] == [
                    str(step[0]) for pair in current for step in pair]
        assert len(refreshed.controls["open-public-pattern-records"]) == 5
        assert all(withdrawn not in href for href in refreshed.controls.get("inspect-chain-token",[]))
        assert withdrawn not in TreePage(withdrawal_path).lines
        assert payment_link() is None
    finally:
        psql(decision("assertion",withdrawn,"release"),db)
    restored = payment_link()
    assert restored and locators[withdrawn] in Page(base+restored,True).text
    print("Campaign-free homepage, published and live profiles and funding trees, filing clocks, citations and withdrawal passed.",flush=True)

    subject = case_id("marsh/subject")
    source = case_id("marsh/unattached-event")
    description = "Fictional certification was filed."
    with writer(db) as connection:
        connection.execute("""
            INSERT INTO core.source_record(dataset,id,publisher,source_key,version,original_url,retrieved_at,
                published_on,terms_key,record_cleared,source_kind,original,extraction,transformation)
            VALUES('synthetic',%s,'Fictional civic register','unattached-event',1,
                'https://example.invalid/unattached-event','2025-05-07T12:00Z','2025-05-07','synthetic',true,'primary',
                jsonb_build_object('official_events',jsonb_build_array(jsonb_build_object(
                    'subject_ids',jsonb_build_array(%s::text),'event_type','election_result',
                    'occurred_on','2025-05-06','description',%s::text))),
                'Authored event','Recorded source fields')
        """,(source,subject,description))
        assert not connection.execute("SELECT FROM core.entity_source WHERE source_id=%s",(source,)).fetchall()
    for action in (None,"suppress","release"):
        if action:
            psql(decision("source",source,action),db)
        profile = Page(base + "/entity/" + subject,True)
        profile_sources = {urlsplit(href).path for href in profile.controls["open-profile-source"]}
        filing_path = "/source/" + source
        assert (filing_path in profile_sources) == (action != "suppress")
        if action != "suppress":
            assert description in Page(base + filing_path,True).text
    check_beneficiary_filing(base, db)


def check_beneficiary_filing(base, db):
    beneficiary = case_id("unrelated/2")
    institution = case_id("unrelated/3")
    source = case_id("beneficiary-only-filing")
    statement = "Fictional notice for the archival catalog"
    locator = "beneficiary_statements[0]"
    with writer(db) as connection:
        connection.execute("""
            INSERT INTO core.source_record(dataset,id,publisher,source_key,version,original_url,retrieved_at,
                published_on,terms_key,record_cleared,source_kind,original,extraction,transformation)
            VALUES('synthetic',%s,'Fictional register bulletin','beneficiary-only-filing',1,
                'https://example.invalid/beneficiary-only-filing','2025-05-07T12:00Z','2025-05-07',
                'synthetic',true,'secondary',jsonb_build_object('beneficiary_statements',
                    jsonb_build_array(jsonb_build_object('beneficiary_id',%s::text,'from_id',%s::text,
                        'relationship','potentially_benefits_from','statement',%s::text))),
                'Authored beneficiary statement','Original beneficiary filing')
        """, (source, beneficiary, institution, statement))
        connection.execute("INSERT INTO core.filing_clock VALUES ('synthetic',%s,'2025-05-07 12:00+00','header')",
                           (source,))
        connection.execute("INSERT INTO core.fact_release VALUES ('synthetic',%s,'beneficiary/1','2025-05-08 09:00+00')",
                           (source,))

    for action in (None, "suppress", "release"):
        if action:
            psql(decision("source", source, action), db)
        visible = action != "suppress"
        for party in (beneficiary, institution):
            profile = Page(base + "/entity/" + party, True)
            assert (statement in profile.text) == visible, (action, party)
            links = [href for href in profile.controls.get("inspect-value-source", [])
                     if urlsplit(href).path == "/source/" + source and urlsplit(href).fragment == "beneficiary-entry-1"]
            assert bool(links) == visible, (action, party, links)
            if links:
                filing = Page(base + links[0], True)
                assert "SourceFactClocks" in filing.components
                assert locator in filing.text and statement in filing.text
