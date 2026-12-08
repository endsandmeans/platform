"""Exercise withdrawal through the built read-only site in a disposable fixture database."""
import json
import select
import subprocess
from urllib.error import HTTPError
from urllib.request import urlopen

from scripts.build_watch import build, directory
from scripts.db import ROOT, psql, reader_environment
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
    assert page(search).links_to(evidence) and page(graph).links_to(evidence)
    assert any(r["id"]==claim for r in export()["relationships"])
    original = page(graph).controls["share-research-view"][0]
    original_download = export()["view"]["href"]
    baseline=export()["data_version"]
    assert build(db)[0] == baseline
    with subprocess.Popen(["node","--import","tsx","tests/publication-snapshot.mjs",claim,uid(213)],
            cwd=ROOT, env={**reader_environment("demo"),"PGDATABASE":db,"EM_WATCH_DIRECTORY":str(directory(db))},
            stdin=subprocess.PIPE,stdout=subprocess.PIPE,text=True) as snapshot:
        try:
            if not select.select([snapshot.stdout],[],[],15)[0] or snapshot.stdout.readline().strip()!="snapshot open":
                raise RuntimeError("Reader snapshot did not open")
            psql(decision("assertion",uid(201),notice=True),db)
            assert build(db)[0] != baseline
            snapshot.communicate(input="continue\n",timeout=15)
            if snapshot.returncode:
                raise RuntimeError("The citation snapshot changed during a withdrawal")
        finally:
            if snapshot.poll() is None:
                snapshot.kill()

    changed=export()["data_version"]
    assert changed!=baseline and page(graph).data_versions=={changed}
    stale = page(original)
    assert "This data edition is unavailable" in stale.text and not stale.links_to(evidence)
    assert page(stale.controls["open-available-edition"][0]).data_versions == {changed}
    try:
        urlopen(base+original_download, timeout=15)
    except HTTPError as error:
        assert error.code == 409 and claim not in error.read().decode()
    else:
        raise AssertionError("Withdrawn edition returned a file")
    assert "This record has been withheld" in page(evidence).text
    assert not page(search).links_to(evidence) and not page(graph).links_to(evidence)
    assert all(r["id"]!=claim for r in export()["relationships"])
    assert "105.25" in page("/campaign/"+uid(5)).text
    psql(decision("assertion",claim,"release"),db)
    assert page(search).links_to(evidence) and any(r["id"]==claim for r in export()["relationships"])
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
    assert "Organization 1" in page("/entity/"+uid(2)).text
    print("Suppression, public notice and release HTTP paths passed")
