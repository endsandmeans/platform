"""Start the built app with a real reader login and follow its HTML links."""
import os
import signal
import socket
import subprocess
import sys
import time
from urllib.error import HTTPError, URLError
from urllib.request import urlopen

from uuid import uuid4

from scripts.db import ROOT, load_demo, migrate, psql
from tests.http_flow import check
from tests.focus_flow import check_focus, check_large_funding_scope
from tests.suppression_flow import check_suppression
from tests.resolution_flow import check_resolution
from tests.watch_flow import check_restricted_publication, check_watch, request as watch_request
from scripts.build_watch import build as build_watch, directory as watch_directory
from tests.participant_flow import check_participants
from tests.person_flow import check_people
from tests.reconciliation_flow import check_reconciliation


def run(mode, db=None, *, verify=None):
    with socket.socket() as sock:
        sock.bind(("127.0.0.1",0))
        port=sock.getsockname()[1]
    base=f"http://127.0.0.1:{port}"
    unavailable=mode=="unavailable"
    reader="public" if unavailable else mode
    environment={**os.environ,"PORT":str(port)}
    if db:
        environment["PGDATABASE"]=db
    # Fail only this spawned process's DB connection. The other readers stay live.
    if unavailable:
        environment.update(PGPORT="1", EM_DB_PORT="1")
    if mode == "demo" and db:
        build_watch(db)
        if verify is None:
            check_restricted_publication(db)
    log_name = f"http-{mode}.log" if verify is None else f"http-{verify.__name__}.log"
    with (ROOT/".scratch"/log_name).open("w") as log:
        server=subprocess.Popen([sys.executable,"-c",f'from scripts.db import serve; serve("{reader}","start")'],
            env=environment,start_new_session=True,stdout=log,stderr=log)
        try:
            for _ in range(100):
                if server.poll() is not None:
                    raise RuntimeError(f"Server exited. See {log.name}")
                try:
                    with urlopen(base+"/server-readiness-probe",timeout=4):
                        break
                except HTTPError as error:
                    if error.code==404:
                        break
                    raise
                except URLError:
                    time.sleep(.2)
            else:
                raise RuntimeError(f"Server startup timed out. See {log.name}")
            if verify is not None:
                verify(base, db)
                return
            if mode == "public":
                assert watch_request(base,"")[0] == 404
                try:
                    with urlopen(base + "/funding-tree/00000000-0000-0000-0000-000000000001",timeout=10):
                        raise AssertionError("Synthetic funding tree opened on the public reader")
                except HTTPError as error:
                    assert error.code == 404, error.code
            if not unavailable:
                check(base,mode=="demo",False)
            subprocess.run(["npm","run","test:browser"],cwd=ROOT,check=True,
                env={**os.environ,"ATLAS_TEST_URL":base,"ATLAS_TEST_MODE":mode})
            if mode=="demo" and db:
                from tests.funding_tree_flow import check_tree, check_tree_limit
                from tests.contest_flow import check_contest
                check_contest(base,db)
                check_tree(base,db)
                check_focus(base,db)
                check_reconciliation(base,db)
                check_suppression(base,db)
                check_resolution(base,db)
                check_people(base,db)
                check_participants(base,db,log.name)
                check_watch(base,db,log.name)
                check_large_funding_scope(base,db)
                check_tree_limit(base,db)
                print("Synthetic watch publication, conditional requests, withdrawal and peer limits passed")
        except HTTPError as error:
            if mode == "demo" and db and db.startswith("em_test_") and error.code >= 500:
                # Preserve the database failure class from the disposable synthetic
                # server without logging queries, connection settings or record data.
                from pathlib import Path
                import re
                output = Path(log.name).read_text(errors="replace")
                states = sorted(set(re.findall(r"\bcode: ['\"]([A-Z0-9]{5})['\"]", output)))
                print("Synthetic reader HTTP",error.code,"PostgreSQL states",states,
                      "statement timeout reported", "statement timeout" in output,flush=True)
            raise
        finally:
            if server.poll() is None:
                os.killpg(server.pid,signal.SIGTERM)
                server.wait(timeout=10)


if __name__=="__main__":
    # The persistent public preview can predate the current application build.
    migrate()
    load_demo()
    from tests.explainer_names import check_explainer_names
    check_explainer_names()
    run("public")
    db="em_test_"+uuid4().hex
    psql("CREATE DATABASE "+db,"postgres")
    try:
        migrate(db)
        load_demo(db)
        # The disposable database is served immediately after loading. Give the
        # planner the fixture's row distributions before concurrent readers start.
        psql("ANALYZE", db)
        run("demo",db)
    finally:
        psql("DROP DATABASE "+db,"postgres")
        import shutil
        if watch_directory(db).exists():
            shutil.rmtree(watch_directory(db))
    run("unavailable")
    from tests.paired_flow import paired_database, check_pages
    with paired_database() as cases:
        run("demo", cases, verify=check_pages)
