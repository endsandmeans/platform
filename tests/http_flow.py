"""Exercise the published HTML and follow the same links a reader uses."""
import argparse
import json
from pathlib import Path
from html.parser import HTMLParser
from urllib.error import HTTPError
from urllib.parse import urlencode
from urllib.request import urlopen


UI = Path(__file__).resolve().parents[1] / "apps/web/ui"
CONTROL_OWNERS = json.loads((UI / "control-owners.json").read_text())
COMPONENT_OWNERS = json.loads((UI / "component-owners.json").read_text())


class Page(HTMLParser):
    def __init__(self, url, demo):
        super().__init__(convert_charrefs=True)
        self.links=[]
        self.controls={}
        self.parts=[]
        self.skip=0
        self.components=set()
        with urlopen(url,timeout=15) as response:
            assert response.status==200, response.status
            self.feed(response.read().decode())
        assert {"AtlasShell", "ResearchPage"} <= self.components, url
        self.text=" ".join(self.parts)
        assert ("All records shown are synthetic." in self.text)==demo, url
        assert "Research data unavailable" not in self.text, url

    def handle_starttag(self,tag,attrs):
        attributes=dict(attrs)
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

    def first(self,prefix):
        return next(link for link in self.links if link.startswith(prefix))


def check(base,demo,expect_imports,expect_transfers=False,expect_withheld=False):
    def get(path): return Page(base+path,demo)
    home=get("/")
    assert "See how influence works." in home.text
    get("/methodology")
    if demo:
        campaign=get(home.first("/campaign/"))
        assert "205.25" in campaign.text and "100.00" in campaign.text
        profile=get(home.first("/entity/"))
        graph=get(profile.first("/network?"))
        deeper=get(next(h for h in graph.links if h.startswith("/network?") and "depth=2" in h))
        claim=get(deeper.first("/evidence/"))
        source=get(claim.first("/source/"))
        assert "Fixture register" in source.text and "Available versions" in source.text
        assert "Trelluvo Loom" in get("/search?q=trelluvo").text
        for q,text in [("Fictional research grant","relationship"),("Fixture register","source")]:
            assert text in get("/search?"+urlencode({"q":q})).text
        filtered=get("/?"+urlencode({"category":"funds","role":"activity","place":"Fictional North"}))
        assert len(set(x for x in filtered.links if x.startswith("/evidence/")))==1
        assert "No published records match" in get("/search?q=Orvindle&from=2026-01-01").text
        get("/entity/00000000-0000-0000-0000-000000000005")  # canonical campaign redirect
    else:
        assert "Orvindle" not in home.text
        assert "No published records match" in get("/search?q=Orvindle").text
        if expect_imports:
            claim=get(home.first("/evidence/"))
            source=get(claim.first("/source/"))
            assert "Open original source file" in source.text
            profile=get(home.first("/entity/"))
            get(profile.first("/source/"))
            # Known identifiers in the pinned public samples. The organization result
            # comes first even when its registration or transfer also matches.
            for search, identifier in [("c00000935", "C00000935"), ("13-3802313", "133802313")]:
                if not expect_transfers and search.startswith("c"): continue
                results=get("/search?"+urlencode({"q":search}))
                first=results.controls["open-search-result"][0]
                assert first.startswith("/entity/"), first
                identity=get(first)
                assert "Official identifiers" in identity.text and identifier in identity.text
                sources=[get(h) for h in set(identity.controls["inspect-value-source"]) if h.startswith("/source/")]
                assert any(identifier in source.text for source in sources)
            first=get("/search?q=")
            second=get(first.controls["next-search-results"][0])
            a=set(first.controls["open-search-result"])
            b=set(second.controls["open-search-result"])
            assert len(a)==60 and b and a.isdisjoint(b)
            assert set(get(second.controls["first-search-results"][0]).controls["open-search-result"])==a
    if expect_withheld:
        assert not demo
        for query in ["C00000935","13-3802313","A1793C1AC2B284C96CB","Federal Election Commission"]:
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
        result=get("/search?q=A1793C1AC2B284C96CB&category=funds")
        assert any(h.startswith("/evidence/") for h in result.controls["open-search-result"])
        assert "No published records match" in get("/search?q=A1793C1AC2B284C96CB&category=member_of").text
        transfers=get("/?category=funds")
        claim=get(transfers.first("/evidence/"))
        assert "reported a" in claim.text and "USD transfer" in claim.text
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
