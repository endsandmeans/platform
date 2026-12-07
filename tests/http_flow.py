"""Exercise the published HTML and follow the same links a reader uses."""
import argparse
import json
import re
from pathlib import Path
from html.parser import HTMLParser
from urllib.error import HTTPError
from urllib.parse import urlencode, urlsplit, parse_qs, urldefrag
from urllib.request import urlopen


UI = Path(__file__).resolve().parents[1] / "apps/web/ui"
CONTROL_OWNERS = json.loads((UI / "control-owners.json").read_text())
COMPONENT_OWNERS = json.loads((UI / "component-owners.json").read_text())


class Page(HTMLParser):
    def __init__(self, url, demo):
        super().__init__(convert_charrefs=True)
        self.anchors=set()
        self.links=[]
        self.controls={}
        self.parts=[]
        self.skip=0
        self.components=set()
        self.data_versions=set()
        with urlopen(url,timeout=15) as response:
            self.url = response.geturl()
            assert response.status==200, response.status
            self.feed(response.read().decode())
        assert {"AtlasShell", "ResearchPage"} <= self.components, url
        self.text=" ".join(self.parts)
        assert ("All records shown are synthetic." in self.text)==demo, url
        assert "Research data unavailable" not in self.text, url

    def handle_starttag(self,tag,attrs):
        attributes=dict(attrs)
        if attributes.get("id"): self.anchors.add(attributes["id"])
        if "data-version" in attributes: self.data_versions.add(attributes["data-version"])
        if component := attributes.get("data-ui"):
            assert component in COMPONENT_OWNERS, component
            self.components.add(component)
        if tag in ("a", "button", "select", "textarea", "input") and attributes.get("type") != "hidden":
            assert attributes.get("data-control") in CONTROL_OWNERS, (tag, attrs)
        if tag in ("script","style"): self.skip+=1
        if tag=="a":
            href=dict(attrs).get("href","")
            self.links.append(href)
            self.controls.setdefault(attributes.get("data-control"),[]).append(href)

    def handle_endtag(self,tag):
        if tag in ("script","style"): self.skip-=1

    def handle_data(self,data):
        if not self.skip and data.strip(): self.parts.append(data.strip())

    def links_to(self, path):
        return any(urlsplit(h).path == path for h in self.links)

    def first(self,prefix):
        return next(link for link in self.links if link.startswith(prefix))


def check(base,demo,expect_imports,expect_transfers=False,expect_withheld=False):
    def get(path): return Page(base+path,demo)
    entry=get("/")
    home=get(entry.controls["open-public-research-records"][0])
    if not demo:
        assert "FocusComparison" not in home.components
    assert "See how influence works." in home.text
    coverage=get("/methodology")
    assert len(home.data_versions)==1 and coverage.data_versions==home.data_versions
    assert "provisional criteria" in coverage.text and "viewpoint plays no part" in coverage.text
    assert "State and local election filings" in coverage.text and "Form 990-N" in coverage.text
    assert "absent connection does not establish inactivity" in coverage.text
    assert coverage.controls["open-disclosure-guidance"][0].startswith("https://www.irs.gov/")
    assert ("bounded local collection covers" in coverage.text) != demo
    catalog=json.loads((UI / "mechanism-explainers.json").read_text())
    edition=catalog["editions"]["1"]
    articles=edition["articles"]
    links=coverage.controls["open-editorial-explainer"]
    assert len(links)==len(articles)
    for link in links:
        query=parse_qs(urlsplit(link).query)
        assert query["explainer_version"]==["1"]
        article=articles[query["explainer"][0]]
        page=get(link)
        assert article["title"] in page.text
        references=page.controls["open-explainer-reference"]
        for paragraph in article["paragraphs"]:
            assert paragraph["text"] in page.text
            for key in paragraph["citations"]:
                source=edition["sources"][key]
                assert source["locator"] in page.text
                target=urlsplit(source["url"])
                if target.netloc:
                    assert source["url"] in references
                else:
                    params=parse_qs(target.query)
                    assert any(urlsplit(url).path==target.path and urlsplit(url).fragment==target.fragment
                               and all(parse_qs(urlsplit(url).query).get(k)==v for k,v in params.items())
                               for url in references)
    missing=get("/methodology?explainer=committee_transfers&explainer_version=999")
    assert catalog["wording"]["unavailable"] in missing.text and "open-explainer-reference" not in missing.controls
    version=next(iter(home.data_versions))
    assert re.fullmatch(r"em1-[0-9a-f]{24}",version)
    for result in (entry, home, coverage):
        shared = result.controls["share-research-view"][0]
        assert base + shared == urldefrag(result.url).url
        pinned = parse_qs(urlsplit(shared).query, keep_blank_values=True)
        assert pinned["data_version"] == [version] and pinned["period"] == ["all-recorded"]
        assert all(field in pinned for field in ("as_of","scope","depth","category","role","place","from","to"))
    if demo:
        assert "Donor A" in entry.text and "Organization 1" in entry.text
        campaign=get(home.first("/campaign/"))
        assert "205.25" in campaign.text and "100.00" in campaign.text
        profile=get(home.first("/entity/"))
        graph=get(profile.first("/network?"))
        deeper=get(next(h for h in graph.links if h.startswith("/network?") and "depth=2" in h))
        claim=get(deeper.first("/evidence/"))
        assert "Last documented" in claim.text and "days old" in claim.text
        assert "Last documented" in graph.text and "Relationship period" in graph.text
        assert "Publication review" in claim.text and ("synthetic-fixture" in claim.text or "legacy-review-state" in claim.text)
        source=get(claim.first("/source/"))
        assert "Fixture register" in source.text and "Available versions" in source.text
        with urlopen(base+"/api/v1/network?focus=00000000-0000-0000-0000-000000000002",timeout=15) as response:
            packet=json.load(response)
            assert packet["data_version"]==version
            exported=packet["relationships"][0]
        older_day=packet["view"]["href"].replace(packet["view"]["as_of"], "2026-01-15")
        with urlopen(base+older_day, timeout=15) as response:
            compared=json.load(response)
            assert compared["view"]["as_of"]=="2026-01-15" and compared["data_version"]==version
            assert all(item["documentation"]["as_of"]=="2026-01-15" for item in compared["relationships"])
            assert response.headers["Content-Location"] == compared["view"]["href"]
        dates=exported["documentation"]
        assert dates["policy_version"]==1 and dates["threshold_days"]==730
        assert dates["sources"] and dates["sources"][0]["precision"]=="day"
        assert dates["sources"][0]["period"] in graph.text
        claim_url="/evidence/"+exported["id"]
        assert exported["statement_version"]==1 and exported["statement"] in get(claim_url).text
        assert get("/search?"+urlencode({"q":exported["statement"]})).links_to(claim_url)
        assert "Research Campaign A" in get("/search?q=Research%20Campaign%20A").text
        for q,text in [("Fictional research grant","relationship"),("Fixture register","source")]:
            assert text in get("/search?"+urlencode({"q":q})).text
        filtered=get("/?"+urlencode({"category":"funds","role":"activity","place":"Fictional North"}))
        assert len(set(x for x in filtered.links if x.startswith("/evidence/")))==1
        assert "No published records match" in get("/search?q=Organization%201&from=2026-01-01").text
        get("/entity/00000000-0000-0000-0000-000000000005")  # canonical campaign redirect
    else:
        assert "Organization 1" not in home.text
        assert "No published records match" in get("/search?q=Organization%201").text
        if expect_imports:
            claim=get(home.first("/evidence/"))
            source=get(claim.first("/source/"))
            assert "Open original source file" in source.text
            profile=get(home.first("/entity/"))
            get(profile.first("/source/"))
            # Verify the identifier printed on this reader's source. No real identifiers are test fixtures.
            for identifier_result in get("/search?q=").controls.get("open-search-result", []):
                if not identifier_result.startswith("/entity/"): continue
                identity=get(identifier_result)
                if "Official identifiers" not in identity.text: continue
                reference=get(identity.controls["inspect-value-source"][0])
                found=re.search(r"CMTE_ID\s+(C[0-9]{8})|EIN\s+([0-9]{9})",reference.text)
                if found:
                    identifier=found.group(1) or found.group(2)
                    query=identifier.lower() if identifier.startswith("C") else identifier[:2]+"-"+identifier[2:]
                    result=get("/search?"+urlencode({"q":query}))
                    assert identifier_result==result.controls["open-search-result"][0]
                    break
            else:
                raise AssertionError("No organization identifier resolved to a source")
            filing=get(get("/?category=identified_in_filing").first("/evidence/"))
            fields=get(filing.first("/source/")).text
            submitted=re.search(r"SUB_DATE\s+(\d{4})\b", fields)
            ending=re.search(r"TAX_PERIOD\s+(\d{4})(\d{2})\b", fields)
            assert submitted and ending
            assert re.search(r"Filing date\s+"+submitted[1]+r"(?![-\d])",fields)
            assert re.search(r"Reporting period ends\s+"+ending[1]+"-"+ending[2]+r"(?![-\d])",fields)
            assert submitted[1] in filing.text
            first=get("/search?q=")
            second=get(first.controls["next-search-results"][0])
            a=set(first.controls["open-search-result"])
            b=set(second.controls["open-search-result"])
            assert len(a)==60 and b and a.isdisjoint(b)
            assert set(get(second.controls["first-search-results"][0]).controls["open-search-result"])==a
    if expect_withheld:
        assert not demo
        for query in ["Fixture register","Federal Election Commission","Internal Revenue Service"]:
            assert "No published records match" in get("/search?"+urlencode({"q":query})).text
        assert not home.controls.get("open-directory-entity") and not home.controls.get("inspect-relationship-evidence")
        with_url=base+"/api/v1/network?focus=00000000-0000-0000-0000-000000000001"
        try:
            urlopen(with_url,timeout=5)
        except HTTPError as error:
            assert error.code==404
        else:
            raise AssertionError("The real-data API must remain closed")
    if expect_transfers:
        assert not demo
        transfers=get("/?category=funds")
        claim=get(transfers.first("/evidence/"))
        assert "documented funding from" in claim.text and "FEC 24G" in claim.text
        assert "Last documented" in claim.text and "Older record" in claim.text
        assert "Documented transfer" in claim.text and "Filing transaction identifier" in claim.text
        payer=get(claim.controls["open-claim-subject"][0])
        sent=next(h for h in payer.controls["inspect-calculation-records"] if "metric=entity_total" in h and "direction=outgoing" in h)
        ledger=get(sent)
        assert transfers.first("/evidence/") in ledger.controls["open-calculation-record"]
        source=get(claim.first("/source/"))
        assert "DISBURSEMENT_USD" in source.text and "Schedule B line" in source.text
        assert any(url.startswith("https://api.open.fec.gov/v1/schedules/schedule_b/") for url in source.links)
    try:
        get("/entity/not-a-uuid")
    except HTTPError as e:
        assert e.code==404,e
    else:
        raise AssertionError("Expected HTTP 404")
    print(("Synthetic" if demo else "Public")+" HTTP research path passed")


if __name__=="__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("base")
    parser.add_argument("--demo",action="store_true")
    parser.add_argument("--expect-imports",action="store_true")
    parser.add_argument("--expect-transfers",action="store_true")
    parser.add_argument("--expect-withheld",action="store_true")
    args=parser.parse_args()
    check(args.base,args.demo,args.expect_imports,args.expect_transfers,args.expect_withheld)
