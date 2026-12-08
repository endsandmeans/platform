"""Exercise publication, invalidation and privacy through the production HTTP reader."""
import json
import sqlite3
import subprocess
from contextlib import closing
from unittest.mock import patch
from pathlib import Path
from urllib.error import HTTPError
from urllib.request import Request, urlopen
from xml.etree import ElementTree as ET

from scripts.build_watch import build, directory
from scripts.db import ROOT, psql, reader_environment, writer
from tests.http_flow import Page
from tests.test_data import uid
from tests.test_suppression import decision

ATOM = {"a": "http://www.w3.org/2005/Atom", "em": "urn:endsandmeans:watch:v1"}


def check_version_reader(db, calculations, *, time_zone=None, publication=None):
    with writer(db) as connection:
        connection.execute("SET LOCAL ROLE em_demo_reader")
        if time_zone:
            connection.execute("SELECT set_config('TimeZone',%s,true)", (time_zone,))
        version, = connection.execute("SELECT data_version FROM api.data_version").fetchone()
    command = ["node", "--import", "tsx", "tests/publication-snapshot.mjs", "--version", version, str(calculations)]
    if time_zone:
        command.append(time_zone)
    subprocess.run(command, cwd=ROOT, check=True, env={**reader_environment("demo"),
        "PGDATABASE": db, "EM_WATCH_DIRECTORY": str(publication if publication is not None else directory(db))})


def request(base, query, tag=None):
    headers = {"If-None-Match": tag} if tag else {}
    try:
        response = urlopen(Request(base + "/api/v1/watch" + query, headers=headers), timeout=15)
    except HTTPError as error:
        response = error
    with response:
        return response.status, response.headers, response.read()


def check_restricted_publication(db):
    # The subsequent privacy flow deliberately withdraws the capacity filing.
    root = directory(db)
    receipt = json.loads((root / "current.json").read_text())
    path = root / "-".join(receipt[key] for key in ("instance", "edition", "revision"))
    with writer(db) as connection, closing(sqlite3.connect(path / "records.sqlite")) as index:
        connection.execute("SET LOCAL ROLE em_demo_reader")
        restricted = connection.execute("SELECT id FROM api.source WHERE NOT export_allowed").fetchall()
        assert restricted and not index.execute("SELECT 1 FROM tree_coverage").fetchone()
        assert not index.execute("SELECT 1 FROM organization_comparison").fetchone()
        assert not index.execute("SELECT 1 FROM organization_mechanisms").fetchone()
        assert not index.execute("SELECT 1 FROM profile_diagram_coverage").fetchone()
        assert not index.execute("SELECT 1 FROM profile_transfer_history_coverage").fetchone()
        assert not index.execute("SELECT 1 FROM profile_transfer_history").fetchone()
        assert not index.execute("SELECT 1 FROM profile_filing_details_coverage").fetchone()
        assert not index.execute("SELECT 1 FROM profile_attribute_history").fetchone()
        assert not index.execute("SELECT 1 FROM profile_typed_disclosure_history").fetchone()
        assert not index.execute("SELECT 1 FROM profile_relationship_coverage").fetchone()
        assert not index.execute("SELECT 1 FROM profile_relationship_edge").fetchone()
        assert not index.execute("SELECT 1 FROM profile_relationship_diagram").fetchone()
        assert not index.execute("SELECT 1 FROM profile_relationship_total").fetchone()
        assert not index.execute("SELECT 1 FROM profile_organization_overview").fetchone()
        assert not index.execute("SELECT 1 FROM publication_source_context").fetchone()
        assert not index.execute("SELECT 1 FROM profile_receipt_trace").fetchone()
        for source, in restricted:
            assert not index.execute("SELECT 1 FROM clock_source WHERE source=?", (str(source),)).fetchone()
            assert not index.execute("SELECT 1 FROM filing_fact WHERE source=?", (str(source),)).fetchone()
        additional = connection.execute("SELECT DISTINCT source_id FROM api.evidence WHERE stance<>'basis'").fetchall()
        assert additional
        for source, in additional:
            assert not index.execute("SELECT 1 FROM basis_only_source WHERE source=?", (str(source),)).fetchone()
        assert connection.execute("SELECT 1 FROM api.place LIMIT 1").fetchone()
        assert not index.execute("SELECT 1 FROM filter_options").fetchone()


def check_watch(base, db, server_log):
    edition, _ = build(db)
    root = directory(db)
    receipt = json.loads((root / "current.json").read_text())
    static = root / (receipt["instance"] + "-" + edition + "-" + receipt["revision"]) / "organization" / (uid(18001) + ".atom.gz")
    stamp = static.stat().st_mtime_ns
    check_version_reader(db, 0)
    other_time_zone = "Asia/Tokyo" if receipt["time_zone"] != "Asia/Tokyo" else "UTC"
    check_version_reader(db, 1, time_zone=other_time_zone)
    pointer = root / "current.json"
    try:
        pointer.write_text("{")
        assert Page(base + "/methodology", True).data_versions == {edition}
        assert request(base, "?organization=" + uid(18001))[0] == 503
    finally:
        pointer.write_text(json.dumps(receipt))
    damaged = root / "damaged-receipt"
    damaged.mkdir()
    edition_path = static.parent.parent
    mirror = damaged / edition_path.name
    mirror.symlink_to(edition_path, target_is_directory=True)
    try:
        check_version_reader(db, 1, publication=damaged)
        (damaged / "current.json").write_text("{")
        check_version_reader(db, 1, publication=damaged)
        for snapshot in ("invalid", "100:102:101,100", "100:102:102", "100:102:101\n"):
            (damaged / "current.json").write_text(json.dumps({**receipt, "snapshot": snapshot}))
            check_version_reader(db, 1, publication=damaged)
        (damaged / "current.json").write_text(json.dumps({**receipt, "compiler": "other"}))
        check_version_reader(db, 1, publication=damaged)
    finally:
        (damaged / "current.json").unlink(missing_ok=True)
        mirror.unlink()
        damaged.rmdir()
    def verify_catalog():
        receipt = json.loads((root / "current.json").read_text())
        path = root / "-".join(receipt[key] for key in ("instance", "edition", "revision"))
        with writer(db) as connection, closing(sqlite3.connect(path / "records.sqlite")) as index:
            connection.execute("SET LOCAL ROLE em_demo_reader")
            expected = {str(row[0]) for row in connection.execute("SELECT id FROM api.watch_organization")}
            assert expected == {row[0] for row in index.execute("SELECT id FROM org")}
    verify_catalog()
    assert build(db) == (edition, False) and static.stat().st_mtime_ns == stamp
    # An empty write dirties the receipt without changing any filing. Its
    # recompilation must reuse the edition files and their update times.
    psql("INSERT INTO core.entity_source SELECT * FROM core.entity_source WHERE false",db)
    assert build(db) == (edition, False) and static.stat().st_mtime_ns == stamp
    org = "?organization=" + uid(18001)
    race = "?race=" + uid(18301)
    statuses = {}
    for scope in [org, race, "?category=funds&from=2025-01-01", "?from=2025-01-01&category=funds"]:
        status, headers, body = request(base, scope)
        assert status == 200, (scope, status)
        assert headers["Content-Type"].startswith("application/atom+xml")
        tree = ET.fromstring(body)
        assert tree.find("em:edition",ATOM).text == edition
        assert "Data current through" in tree.findtext("a:subtitle", namespaces=ATOM)
        entries = tree.findall("a:entry",ATOM)
        assert entries and all(e.find("a:link",ATOM).get("href").startswith("/source/") for e in entries)
        assert all(e.find("a:summary",ATOM) is not None for e in entries)
        for tag in [headers["ETag"],"W/" + headers["ETag"]]:
            assert request(base,scope,tag)[::2] == (304,b"")
        statuses[scope] = (headers["ETag"],body)
    assert statuses["?category=funds&from=2025-01-01"] == statuses["?from=2025-01-01&category=funds"]
    assert uid(18202).encode() in statuses[race][1]
    other_race = "?race=" + uid(18302)
    def ids(body):
        return [entry.text for entry in ET.fromstring(body).findall("a:entry/a:id",ATOM)]
    assert ids(request(base,other_race)[2]) == ids(statuses[race][1])
    for invalid in ["?q=private-scope-probe", "?category=funds&category=funds", "?from=2025-02-30", "?category=absent", org+"&from=2025-01-01"]:
        assert request(base,invalid)[0] == 400
    assert request(base,"?organization="+uid(999999))[0] == 404
    psql(decision("source", uid(18202)),db)
    assert request(base,race,statuses[race][0])[0] == 503
    assert request(base,org,statuses[org][0])[0] == 503
    new, changed = build(db)
    assert changed and new != edition
    status, headers, body = request(base,race,statuses[race][0])
    assert status == 200 and headers["ETag"] != statuses[race][0] and uid(18202).encode() not in body
    assert ids(request(base,other_race)[2]) == ids(body)
    # A transaction can acquire its ID before the saved snapshot and commit
    # after it. The same freshness test must catch that interleaving.
    with writer(db) as older:
        older.execute("SELECT pg_current_xact_id()")
        psql(decision("source",uid(18202),"release"),db)
        build(db)
        older.execute(decision("source",uid(18202)))
    assert request(base,race)[0] == 503
    check_version_reader(db, 1)
    psql(decision("source",uid(18202),"release"),db)
    build(db)
    # A filing that is visible but excluded from export can be associated with
    # an existing organization without changing the original source bytes.
    # That organization's previously generated file must disappear.
    psql("INSERT INTO core.entity_source VALUES ('synthetic','" + uid(18001) + "','" + uid(114) + "')", db)
    assert request(base,org,statuses[org][0])[0] == 503
    build(db)
    assert request(base,org,statuses[org][0])[0] == 404
    verify_catalog()
    for _ in range(65):
        status, headers, _ = request(base,race)
        if status == 429:
            assert int(headers["Retry-After"]) > 0
            break
    else:
        raise AssertionError("The socket peer did not reach its feed limit")
    assert "private-scope-probe" not in Path(server_log).read_text()
    check_cash_comparison(db)


def check_cash_comparison(db):
    from tests.test_accounting_properties import Line, write_filing
    with writer(db) as connection:
        for number, line in enumerate([
            Line(3,4,"USD",250,"accepted"), Line(4,4,"EUR",100,"accepted"),
            Line(3,4,"EUR",None,"accepted"), Line(4,3,"CAD",-24,"accepted"),
        ], 350):
            write_filing(connection,number,1,line)
    build(db)
    root = directory(db)
    receipt = json.loads((root/"current.json").read_text())
    edition = root / "-".join(receipt[key] for key in ("instance","edition","revision"))
    with patch.dict("os.environ", PGDATABASE=db):
        subprocess.run(["node","--import","tsx","tests/watch-cash.mjs",str(edition)],
                       cwd=ROOT,env=reader_environment("demo"),check=True)
