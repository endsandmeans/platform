"""Start the built app with a real reader login and follow its HTML links."""
import os
import signal
import socket
import subprocess
import sys
import time
from urllib.error import URLError
from urllib.request import urlopen

from scripts.db import ROOT, load_demo
from tests.http_flow import check


def run(mode):
    with socket.socket() as sock:
        sock.bind(("127.0.0.1",0))
        port=sock.getsockname()[1]
    base=f"http://127.0.0.1:{port}"
    with (ROOT/".scratch"/f"http-{mode}.log").open("w") as log:
        server=subprocess.Popen([sys.executable,"-c",f'from scripts.db import serve; serve("{mode}","start")'],
            env={**os.environ,"PORT":str(port)},start_new_session=True,stdout=log,stderr=log)
        try:
            for _ in range(100):
                if server.poll() is not None:
                    raise RuntimeError(f"Server exited. See {log.name}")
                try:
                    with urlopen(base,timeout=4):
                        break
                except URLError:
                    time.sleep(.2)
            else:
                raise RuntimeError(f"Server startup timed out. See {log.name}")
            check(base,mode=="demo",False)
        finally:
            if server.poll() is None:
                os.killpg(server.pid,signal.SIGTERM)
                server.wait(timeout=10)


if __name__=="__main__":
    load_demo()
    for mode in ("public","demo"):
        run(mode)
