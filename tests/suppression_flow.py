"""Exercise withdrawal through the built read-only site in a disposable fixture database."""
import json
from urllib.error import HTTPError
from urllib.request import urlopen

from scripts.db import psql
from tests.http_flow import Page
from tests.test_data import uid
from tests.test_suppression import decision


def check_suppression(base, db):
    def page(path):
        return Page(base+path, True)

    def export():
        with urlopen(base+"/api/v1/network?focus="+uid(2)+"&depth=2",timeout=15) as response:
            return json.load(response)

    claim=uid(202)
    evidence="/evidence/"+claim
    search="/search?q=Fictional%20research%20grant"
    graph="/network?focus="+uid(2)+"&depth=2"
    assert evidence in page(search).links and evidence in page(graph).links
    assert any(r["id"]==claim for r in export()["relationships"])
    psql(decision("assertion",uid(201),notice=True),db)
    assert "This record has been withheld" in page(evidence).text
    assert evidence not in page(search).links and evidence not in page(graph).links
    assert all(r["id"]!=claim for r in export()["relationships"])
    assert "105.25" in page("/campaign/"+uid(5)).text
    psql(decision("assertion",claim,"release"),db)
    assert evidence in page(search).links and any(r["id"]==claim for r in export()["relationships"])
    assert "205.25" in page("/campaign/"+uid(5)).text
    psql(decision("entity",uid(2)),db)
    for path in ("/entity/"+uid(2),"/api/v1/network?focus="+uid(2)):
        try:
            urlopen(base+path,timeout=15)
        except HTTPError as error:
            assert error.code==404
        else:
            raise AssertionError("A privately withheld entity was exposed")
    psql(decision("entity",uid(2),"release"),db)
    assert "Orvindle Relay" in page("/entity/"+uid(2)).text
    print("Suppression, public notice and release HTTP paths passed")
