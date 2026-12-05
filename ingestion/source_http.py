"""HTTPS GET transport for the registered publisher paths, including each redirect."""

import json
from pathlib import Path
import subprocess
import tempfile
from urllib.parse import unquote, urlsplit

from scripts.db import ROOT

ORIGINS = json.loads((ROOT / "governance/computation.json").read_text())[
    "publisher_origins"
]


def require_publisher_url(url):
    parsed = urlsplit(url)
    path = unquote(parsed.path)
    permitted = ORIGINS.get(parsed.hostname, ())
    if (
        parsed.scheme != "https"
        or parsed.username is not None
        or parsed.password is not None
        or parsed.port not in (None, 443)
        or parsed.fragment
        or "\\" in path
        or any(piece in (".", "..") for piece in path.split("/"))
        or not any(
            path == prefix or (prefix.endswith("/") and path.startswith(prefix))
            for prefix in permitted
        )
    ):
        raise ValueError("Unregistered publisher URL or redirect")


def download(url, destination, *, timeout=180, limit=120_000_000):
    for _ in range(6):
        require_publisher_url(url)
        result = subprocess.run(
            [
                "curl",
                "--disable",
                "--fail",
                "--silent",
                "--show-error",
                "--proto",
                "=https",
                "--max-time",
                str(timeout),
                "--max-filesize",
                str(limit),
                "--output",
                str(destination),
                "--write-out",
                "%{response_code}\n%{redirect_url}",
                "--",
                url,
            ],
            capture_output=True,
            check=True,
            text=True,
        )
        status, _, target = result.stdout.partition("\n")
        if status in ("301", "302", "303", "307", "308") and target:
            url = target
            continue
        if status != "200":
            raise ValueError(f"Publisher returned unexpected HTTP status {status}")
        return
    raise ValueError("Publisher redirect limit exceeded")


def fetch_bytes(url):
    directory = ROOT / ".scratch" / "ingestion"
    directory.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=directory) as temporary:
        target = Path(temporary) / "response"
        download(url, target, timeout=30, limit=3_000_000)
        return target.read_bytes()
