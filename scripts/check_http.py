"""Start the built app with a real reader login and follow its HTML links."""
import os
import signal
import socket
import subprocess
import sys
import time
from urllib.error import HTTPError, URLError
from urllib.request import urlopen

from scripts.db import ROOT, load_demo
from tests.http_flow import check


def run(mode):
    with socket.socket() as sock:
        sock.bind(("127.0.0.1",0))
        port=sock.getsockname()[1]
    base=f"http://127.0.0.1:{port}"
    unavailable=mode=="unavailable"
    reader="public" if unavailable else mode
    environment={**os.environ,"PORT":str(port)}
    # Fail only this spawned process's DB connection. The other readers stay live.
    if unavailable:
        environment.update(PGPORT="1", EM_DB_PORT="1")
    with (ROOT/".scratch"/f"http-{mode}.log").open("w") as log:
        server=subprocess.Popen([sys.executable,"-c",f'from scripts.db import serve; serve("{reader}","start")'],
            env=environment,start_new_session=True,stdout=log,stderr=log)
        try:
            for _ in range(100):
                if server.poll() is not None:
                    raise RuntimeError(f"Server exited. See {log.name}")
                try:
                    with urlopen(base+("/search-unavailable-probe" if unavailable else ""),timeout=4):
                        break
                except HTTPError as error:
                    if unavailable and error.code==404:
                        break
                    raise
                except URLError:
                    time.sleep(.2)
            else:
                raise RuntimeError(f"Server startup timed out. See {log.name}")
            if not unavailable:
                check(base,mode=="demo",False)
            subprocess.run(["npm","run","test:browser"],cwd=ROOT,check=True,
                env={**os.environ,"ATLAS_TEST_URL":base,"ATLAS_TEST_MODE":mode})
        finally:
            if server.poll() is None:
                os.killpg(server.pid,signal.SIGTERM)
                server.wait(timeout=10)


if __name__=="__main__":
    load_demo()
    for mode in ("public","demo","unavailable"):
        run(mode)
