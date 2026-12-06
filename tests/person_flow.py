"""Check a mixed network and a withdrawn institutional role through the actual site."""
import json
from urllib.error import HTTPError
from urllib.parse import urlencode
from urllib.request import urlopen

from scripts.db import writer
from tests.http_flow import Page
from tests.test_person_publication import PERSON, INSTITUTION, CAPACITY


def check_people(base, database):
    def page(path):
        return Page(base + path, True)

    def unavailable(path):
        try:
            with urlopen(base + path, timeout=15) as response:
                raise AssertionError((path,response.status))
        except HTTPError as error:
            assert error.code == 404, error

    graph = "/network?focus=" + INSTITUTION + "&depth=2"
    download = "/api/v1/network?focus=" + INSTITUTION + "&depth=2&traceTo=" + PERSON
    evidence = "/entity/" + PERSON
    assert "Director" in page(evidence).text
    assert page(graph).links_to(evidence)
    assert "download-network-records" not in page("/network?focus=" + PERSON).controls
    unavailable("/api/v1/network?focus=" + PERSON)
    try:
        urlopen(base + download + "&place=" + PERSON, timeout=15)
    except HTTPError as error:
        assert error.code == 400 and PERSON not in error.read().decode()
    else:
        raise AssertionError("Unrecognized filter text was accepted for download")
    with urlopen(base + download,timeout=15) as result:
        packet = json.load(result)
    serialized = json.dumps(packet)
    assert packet["relationships"] and PERSON not in serialized and CAPACITY not in serialized
    assert all(n["kind"] != "person" for n in packet["nodes"])
    assert "Quelluvo Fenwickle" not in serialized and packet["view"]["trace"]["target"] is None

    with writer(database) as db:
        db.execute("INSERT INTO core.claim_review(dataset,attribute_id,decision,human_reviewer,basis) SELECT dataset,id,'hold','Fixture editor','Capacity evidence withheld' FROM core.entity_attribute WHERE entity_id=%s AND source_id=%s",(PERSON,CAPACITY))
    unavailable(evidence)
    unavailable("/network?focus=" + PERSON)
    unavailable("/source/" + CAPACITY)
    assert not page("/?view=research").links_to(evidence)
    assert not page(graph).links_to(evidence)
    assert "No published records match" in page("/search?" + urlencode({"q":"Quelluvo Fenwickle"})).text
    assert "Orvindle Relay" in page("/entity/" + INSTITUTION).text
    print("Person capacity, mixed-network download and withdrawal HTTP paths passed")
