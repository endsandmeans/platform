"""Exercise reversible entity resolution through the built research application."""
import json
from urllib.request import urlopen

from tests.test_data import uid
from tests.test_resolution import observe, decide
from scripts.db import psql


def check_resolution(base, db):
    # The old profile URL must remain reversible in clients that follow redirects.
    psql(observe(2,851,"FX-42")+observe(3,852,"FX-42"),db)
    original="/entity/"+uid(3)
    def location():
        with urlopen(base+original,timeout=15) as response:
            return response.geturl()
    assert location()==base+original
    psql(decide("merge"),db)
    assert location()==base+"/entity/"+uid(2)
    with urlopen(base+"/api/v1/network?depth=1&focus="+uid(3),timeout=15) as response:
        graph=json.load(response)
    assert graph["view"]["focus"]==uid(2)
    assert any(e["id"]==uid(203) and e["subject"]==e["object"] for e in graph["relationships"])
    psql(decide("split"),db)
    assert location()==base+original
    with urlopen(base+"/api/v1/network?depth=1&focus="+uid(3),timeout=15) as response:
        assert json.load(response)["view"]["focus"]==uid(3)
    print("Exact-identifier merge, profile redirect and split HTTP paths passed")
