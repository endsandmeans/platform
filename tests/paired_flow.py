"""Compare two fictional causes through the same production readers."""
from collections import Counter
from contextlib import closing, contextmanager
from decimal import Decimal
import gzip
import hashlib
import json
import sqlite3
from urllib.parse import parse_qs, urlencode, urlsplit
from uuid import UUID, uuid4
import shutil
from xml.etree import ElementTree as ET

from scripts.build_watch import directory, pointers
from scripts.db import ROOT, migrate, psql, writer
from tests.http_flow import Page
from tests.watch_flow import ATOM, request


def case_id(key):
    return str(UUID(hashlib.md5(("paired-disclosure/" + key).encode(), usedforsecurity=False).hexdigest()))


@contextmanager
def paired_database():
    db = "em_test_" + uuid4().hex
    psql("CREATE DATABASE " + db, "postgres")
    try:
        migrate(db)
        psql((ROOT / "tests/fixtures/paired_disclosures.sql").read_text(), db)
        psql("ANALYZE", db)
        yield db
    finally:
        psql("DROP DATABASE " + db, "postgres")
        if directory(db).exists():
            shutil.rmtree(directory(db))


def check_records(db):
    with writer(db) as c:
        c.execute("SET LOCAL ROLE em_demo_reader")
        c.execute("SET LOCAL statement_timeout='20s'")
        c.execute("SET LOCAL enable_nestloop=off")
        c.execute("SET LOCAL jit=off")
        counts = c.execute("SELECT (SELECT count(*) FROM api.entity), (SELECT count(*) FROM api.transfer)").fetchone()
        assert counts == (214, 18), counts
        rules = c.execute("""
            SELECT entity_id,method,observed,scope_count,evidence
            FROM api.organization_mechanisms(NULL,NULL,NULL,NULL,NULL,NULL,30,80,3,1,80,50,60)
        """).fetchall()
        sources = {str(row[0]) for row in c.execute("SELECT id FROM api.source")}
        def cited(value):
            if isinstance(value, list):
                return bool(value) and all(cited(item) for item in value)
            return str(value['source_id']) in sources
        assert all(cited(row[4]) for row in rules)
        items = c.execute("""
            SELECT role,participant,overall_count,committee_ids,evidence
            FROM api.infrastructure_in_period(NULL,NULL)
        """).fetchall()
        for side in ("marsh", "tram"):
            def subject(role):
                return case_id(side + "/" + role)
            for role, expected_share, days, age in (("subject","90.0000","3","9"),("child","100.0000","4","9")):
                results = {method:(value,population) for entity,method,value,population,_ in rules
                           if str(entity) == subject(role)}
                assert results == {"recent_formation":(age,6), "post_election_disclosure":(days,4),
                                   "multi_step_chain":("3",4), "single_source_committee":(expected_share,6),
                                   "pass_through_spending":("80.0000" if role=="subject" else "100.0000",4)}, results
            assert all(str(row[0]) != subject("control") for row in rules)
            treasurer = next(row for row in items if row[0] == "treasurer" and subject("subject") in map(str,row[3]))
            assert treasurer[2] == 2 and set(map(str,treasurer[3])) == {subject("child"),subject("subject")}
            for vendor, role in (("printing","expenditure_payee"),("delivery","disbursement_payee")):
                item = next(row for row in items if row[0] == role and str(row[1]) == case_id(vendor))
                assert item[2] == len(item[3]) == len(item[4]) == 204 and subject("subject") in map(str,item[3])
            trace = c.execute("""SELECT step,payer,share FROM api.committee_receipt_trace(
                %s::uuid[],NULL,NULL,NULL,NULL,NULL)""", ([subject("child")],)).fetchall()
            assert (1,subject("subject"),Decimal(100)) in [(n,str(p),v) for n,p,v in trace]
            assert (2,subject("parent"),Decimal(90)) in [(n,str(p),v) for n,p,v in trace]
            for role,expected in (("subject",{"chosen":(80,0),"current":(100,100)}),
                                  ("control",{"chosen":(100,100),"current":(100,100)})):
                lines = c.execute("""SELECT snapshot,fact,value,source_id,locator,filing_time,site_time
                    FROM api.organization_disclosure(%s,'2025-05-06') WHERE fact IN ('receipts','spending')""",
                                  (subject(role),)).fetchall()
                for day,(spending,receipts) in expected.items():
                    assert all(str(source) in sources and locator and filed and released
                               for period,fact,value,source,locator,filed,released in lines if period == day)
                    totals = tuple(sum(Decimal(row[2]) for row in lines if row[:2] == (day,fact))
                                   for fact in ("spending","receipts"))
                    assert totals == (spending,receipts), (side,role,day,totals)
        c.execute("RESET ROLE")
        c.execute("SET LOCAL ROLE em_reader")
        assert c.execute("SELECT count(*) FROM api.entity").fetchone() == (0,)


class ProfilePage(Page):
    def __init__(self, url):
        self.presentation = []
        super().__init__(url, True)

    def handle_starttag(self, tag, attrs):
        attributes = dict(attrs)
        component = attributes.get("data-ui")
        control = attributes.get("data-control")
        if component in {"OrganizationAttributes", "MechanismLabels", "FilingParticipants"} or control == "open-mechanism-explainer":
            self.presentation.append((tag, component, control, attributes.get("data-slot"), attributes.get("class")))
        super().handle_starttag(tag, attrs)


def check_pages(base, db):
    from tests.public_home_flow import check_public_home
    check_records(db)
    root = directory(db)
    receipt = json.loads((root / "current.json").read_text())
    index = root / "-".join(receipt[k] for k in ("instance", "edition", "revision")) / "records.sqlite"
    subject = case_id("marsh/subject")
    event_subject = case_id("unrelated/1")
    event_source = case_id("unrelated/1/event")
    queries = json.loads((ROOT / "governance/watch-index-v1.json").read_text())["queries"]

    def stored_rows(cursor):
        columns = [column[0] for column in cursor.description]
        return json.dumps([dict(zip(columns,line,strict=True)) for line in cursor])

    with writer(db) as connection, closing(sqlite3.connect(index.as_uri() + "?mode=ro", uri=True)) as compiled:
        connection.execute("SET LOCAL ROLE em_demo_reader")
        packed_overview, = compiled.execute(queries["profileOrganizationOverview"], (subject,)).fetchone()
        overview = json.loads(gzip.decompress(packed_overview))
        attached = connection.execute("SELECT source_id::text FROM api.entity_source WHERE entity_id=%s ORDER BY source_id",
                                      (subject,)).fetchall()
        assert overview["attachedSourceIds"] == [source for source, in attached]
        packed_sources, = compiled.execute(queries["publicationSourceContext"]).fetchone()
        source_context = json.loads(packed_sources)
        coverage, = connection.execute("""SELECT max(coalesce((publisher_filed_at AT TIME ZONE 'UTC')::date,
            CASE WHEN filing_period ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' THEN filing_period::date END))::text
            FROM api.filing_clock""").fetchone()
        credits = connection.execute("SELECT attribution,min(id::text) FROM api.source GROUP BY attribution ORDER BY attribution")
        assert source_context == {"coverage":coverage,"credits":[dict(attribution=label,source_id=source) for label,source in credits]}
        identity, = connection.execute("""SELECT to_jsonb(e) FROM (
            SELECT e.*,e.name_source_id AS source_id,e.name_classification AS classification,
                e.name_attribute_id AS attribute_id,jsonb_build_object('source_id',e.type_source_id,
                  'attribute_id',e.type_attribute_id,'classification',e.type_classification) AS type_evidence
            FROM api.entity e WHERE e.id=%s
        ) e""", (subject,)).fetchone()
        assert overview["identity"] == identity
        attributes = connection.execute("""SELECT to_jsonb(filtered) FROM (
            SELECT id AS attribute_id,entity_id,attribute,coalesce(institution_name,series) AS series,
                revision,value,statement,source_id,locator,classification,is_current
            FROM api.entity_attribute WHERE entity_id=%s ORDER BY entity_id,attribute,series,is_current DESC,revision DESC
        ) filtered""", (subject,)).fetchall()
        assert overview["attributes"] == [attribute for attribute, in attributes]
        identifiers = connection.execute("""SELECT to_jsonb(filtered) FROM (
            SELECT namespace,identifier,source_id FROM api.entity_identifier WHERE entity_id=%s ORDER BY namespace,identifier
        ) filtered""", (subject,)).fetchall()
        assert overview["identifiers"] == [identifier for identifier, in identifiers]
        receipt_trace, = compiled.execute(queries["profileReceiptTrace"], (subject,)).fetchone()
        live_trace = connection.execute("""SELECT to_jsonb(trace) FROM (
            SELECT root,step,payee,recipient_name,payer,payer_name,currency,share::text AS share,terminal,visited,evidence
            FROM api.synthetic_committee_receipt_trace(%s)
        ) trace""", (subject,)).fetchall()
        assert live_trace and json.loads(gzip.decompress(receipt_trace)) == [step for step, in live_trace]
        event_overview, = compiled.execute(queries["profileOrganizationOverview"], (event_subject,)).fetchone()
        event, = json.loads(gzip.decompress(event_overview))["events"]
        assert (event["source_id"], event["locator"], event["event_period"], event["event_type"]) == (
            event_source, "official_events[0]", "2025-04-30", "vote",
        )
        expected = [row for row, in connection.execute("""
            SELECT to_jsonb(facts) FROM (
                SELECT entity_id::text,entity_name,org_class,jurisdiction,fact,unit,value,population::text,
                       placement::text,quartiles::text[],evidence
                FROM api.organization_comparison(ARRAY[%s::uuid],NULL,NULL,NULL,NULL,NULL)
            ) facts
        """, (subject,))]
        packed, = compiled.execute("SELECT records FROM organization_comparison WHERE id=?", (subject,)).fetchone()
        cached = json.loads(gzip.decompress(packed))
        def comparison_fields(rows):
            return [dict(row, evidence=sorted(json.dumps(citation,sort_keys=True) for citation in pointers(row["evidence"])))
                    for row in rows]
        assert comparison_fields(cached) == comparison_fields(expected)
        assert compiled.execute("SELECT complete FROM profile_diagram_coverage").fetchone() == (1,)
        assert compiled.execute("SELECT complete FROM profile_transfer_history_coverage").fetchone() == (1,)
        assert compiled.execute("SELECT count(*) FROM profile_transfer_history").fetchone() == (18,)
        inputs = stored_rows(compiled.execute(queries["profileTransferHistory"], {"organization":subject}))
        dated = connection.execute("SELECT * FROM api.profile_disclosure_transfer_facts(%s,'2025-05-06',%s::jsonb)",
                                   (subject,inputs)).fetchall()
        live = connection.execute("SELECT * FROM api.synthetic_organization_disclosure_transfers(%s,'2025-05-06')",
                                  (subject,)).fetchall()
        assert Counter(dated) == Counter(live) and {row[0] for row in dated} == {"chosen","current"}
        assert compiled.execute(queries["profileRelationshipCoverage"]).fetchone() == (1,)
        cached = compiled.execute(queries["profileRelationshipEdges"], (subject,)).fetchall()
        edges = [json.loads(gzip.decompress(edge)) for edge,_ in cached]
        marks = [json.loads(gzip.decompress(mark)) for _,mark in cached if mark is not None]
        totals = [json.loads(gzip.decompress(row)) for row, in compiled.execute(queries["profileRelationshipTotals"], (subject,))]
        clocks = {edge["id"]: edge.pop("clocks") for edge in edges}
        for day in ("2025-05-06", "2034-06-01"):
            connection.execute("SELECT set_config('endsandmeans.documentation_day',%s,true)", (day,))
            live_edges, live_totals, live_marks = connection.execute(
                "SELECT * FROM api.synthetic_organization_profile_records(%s)", (subject,)).fetchone()
            docs = dict(connection.execute("""
                SELECT id,api.documentation_age(clocks,api.documentation_day(),older_after_days,version)
                FROM jsonb_each(%s::jsonb) e(id,clocks) CROSS JOIN api.relationship_age_policy
            """, (json.dumps(clocks),)).fetchall())
            assert [dict(edge, documentation=docs[edge["id"]]) for edge in edges] == live_edges
            assert totals == live_totals and marks == live_marks
        coverage = queries["profileFilingDetailsCoverage"]
        profile = {"organization":subject}
        assert compiled.execute(coverage, profile).fetchone() == (1,)
        attributes = stored_rows(compiled.execute(queries["profileAttributeHistory"], (subject,)))
        typed = stored_rows(compiled.execute(queries["profileTypedDisclosureHistory"], (subject,)))
        details = connection.execute("SELECT * FROM api.profile_disclosure_detail_facts('2025-05-06',%s::jsonb,%s::jsonb)",
                                     (attributes,typed)).fetchall()
        current = connection.execute("SELECT * FROM api.organization_disclosure_details(%s,'2025-05-06')",
                                     (subject,)).fetchall()
        assert len(details) == 14 and Counter(details) == Counter(current)
        live_attributes, live_dated = connection.execute(
            "SELECT * FROM api.synthetic_profile_attribute_inputs(%s)", (subject,)
        ).fetchone()
        assert live_attributes == overview["attributes"]
        for selected_date in ("2025-05-06", "2025-05-16"):
            from_shared_attributes = connection.execute("""
                SELECT * FROM api.profile_disclosure_detail_facts(%s::date,%s::jsonb,%s::jsonb)
            """, (selected_date, json.dumps(live_dated), typed)).fetchall()
            from_reader = connection.execute("""
                SELECT * FROM api.organization_disclosure_details(%s,%s::date)
            """, (subject, selected_date)).fetchall()
            assert Counter(from_shared_attributes) == Counter(from_reader)
        with closing(sqlite3.connect(":memory:")) as tied:
            compiled.backup(tied)
            for series in ("report_due", "report_due/other"):
                tied.execute("""INSERT INTO profile_attribute_history
                    SELECT entity_id,source_id,attribute,?,revision,value,locator||'.other',is_current,
                        publisher_filed_at,filing_period,first_published_at FROM profile_attribute_history
                    WHERE entity_id=? AND attribute='registration_detail' AND series='report_due'""", (series,subject))
                assert tied.execute(coverage, profile).fetchone() is None
                tied.rollback()
        cutoffs = connection.execute("""
            SELECT t.currency,cut[1]::text,cut[2]::text FROM (
                SELECT currency,percentile_disc(ARRAY[1.0/3,2.0/3]::double precision[])
                    WITHIN GROUP (ORDER BY abs(amount)) AS cut
                FROM api.transfer WHERE amount IS NOT NULL GROUP BY currency
            ) t ORDER BY t.currency
        """).fetchall()
        assert compiled.execute("SELECT * FROM profile_diagram_boundary ORDER BY currency").fetchall() == cutoffs
    event_page = Page(base + "/entity/" + event_subject, True)
    assert "OfficialEventTimeline" in event_page.components and event["statement"] in event_page.text
    assert source_context["coverage"] in event_page.text
    assert all(any(credit["source_id"] in link for link in event_page.controls["inspect-value-source"])
               for credit in source_context["credits"])
    event_link = next(href for href in event_page.controls["inspect-value-source"] if event_source in href)
    event_filing = Page(base + event_link, True)
    assert event["locator"] in event_filing.text and event["statement"] in event_filing.text
    from tests.funding_tree_flow import TreePage
    views = {}
    xhtml = "{http://www.w3.org/1999/xhtml}"
    def methods_in(links):
        return tuple(parse_qs(urlsplit(link).query)["metric"][0] for link in links)
    for side, label, objective in (("marsh","Committee A4","fictional marsh survey"),("tram","Committee B4","fictional tram timetable project")):
        origin_tree = TreePage(base + "/funding-tree/" + case_id(side + "/origin"))
        assert "SYN-GRANT-01" in origin_tree.text
        assert case_id(side + "/child-spend") not in origin_tree.lines
        for role in ("subject","child","control"):
            org = case_id(side + "/" + role)
            page = ProfilePage(base + "/entity/" + org + "?as_of=2025-05-06")
            assert objective in page.text and "OrganizationAttributes" in page.components
            methods = methods_in(page.controls.get("open-mechanism-explainer", []))
            assert len(methods) == (0 if role == "control" else 5), (side,role,methods)
            if role != "control":
                assert "Pass-through spending" in page.text and "60 days" in page.text
                assert "4 qualifying organizations in this scope" in page.text
                link = next(href for href in page.controls["open-mechanism-explainer"] if parse_qs(urlsplit(href).query)["metric"] == ["pass_through_spending"])
                assert parse_qs(urlsplit(link).query)["metric_version"] == ["1"]
                method_page = Page(base + link,True)
                assert method_page.controls["open-explainer-reference"]
                assert "50%" in method_page.text, (link, method_page.url)
                assert "Committees served overall: 204" in page.text and "Committees served overall: 2" in page.text
            feed = page.controls["subscribe-filing-scope"][0]
            status, headers, body = request(base, "?" + urlsplit(feed).query)
            assert status == 200
            tree = ET.fromstring(body)
            entries = tree.findall("a:entry",ATOM)
            assert entries and request(base,"?" + urlsplit(feed).query,headers["ETag"])[0] == 304
            for entry in entries:
                content = list(entry.find("a:summary",ATOM)[0])
                for position, heading in enumerate(content):
                    if heading.tag != xhtml+"h3" or urlsplit(heading[0].get("href")).path != "/entity/"+org:
                        continue
                    fields = content[position+2]
                    assert fields.tag == xhtml+"dl"
                    links = [a.get("href") for a in fields[-1].iter(xhtml+"a")
                             if urlsplit(a.get("href")).path == "/methodology"]
                    assert methods_in(links) == methods
                    if role != "control":
                        label_text = "".join(fields[-1].itertext())
                        assert "4 qualifying organizations in this scope" in label_text and "60 days" in label_text
                    break
                else:
                    continue
                break
            else:
                raise AssertionError("Organization feed has no corresponding attribute strip")
            if role == "subject":
                funding = TreePage(base + page.controls["open-funding-tree"][0])
                assert "Independent expenditure" in funding.text and "supporting Candidate D" in funding.text
                assert "opposing Candidate D" in funding.text and "paid for" not in funding.text
                graph = Page(base+"/network?"+urlencode({"focus":org,"depth":1,"inspect":"entity."+org}),True)
                assert methods_in(graph.controls["open-mechanism-explainer"]) == methods
                assert set(methods) <= set(methods_in(graph.controls["open-graph-mechanism-explainer"]))
                for scope in ({}, {"category": "funds"}):
                    query = urlencode({"q": label, **scope})
                    search = Page(base + "/search?" + query, True)
                    assert search.links_to("/entity/" + org)
                    assert methods_in(search.controls["open-mechanism-explainer"]) == methods
            first = entries[0].find("a:link",ATOM).get("href")
            filing = Page(base+first,True)
            assert urlsplit(filing.url).path == urlsplit(first).path
            locator = entries[0].find("a:summary",ATOM)[0].find(xhtml+"p").find(xhtml+"a").text
            assert locator in filing.text, (side,role,locator)
            # Compare the registered controls, order of labels and attribute
            # layout; the two invented objectives and source IDs differ.
            signature = (methods, page.presentation)
            if role in views:
                assert views[role] == signature, (side,role)
            views[role] = signature
    print("Paired profiles, filing links, feeds, thresholds, vendor counts, receipt traces and both disclosure dates passed.",flush=True)
    check_public_home(base, db)
    from tests.beneficiary_flow import check_beneficiaries
    check_beneficiaries(base, db, subject, case_id("marsh/child"))


if __name__ == "__main__":
    from scripts.check_http import run
    with paired_database() as db:
        run("demo",db,verify=check_pages)
