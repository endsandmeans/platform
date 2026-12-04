"""Synchronize reviewed source policies, detect changes and record human decisions."""

import argparse
import hashlib
import json
import re
import subprocess
from datetime import datetime, timezone
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin

from scripts.db import ROOT, psql

TERMS = ROOT / "ingestion" / "terms"


def digest(data):
    return hashlib.sha256(data).hexdigest()


def sql_text(value):
    return "convert_from(decode('" + value.encode().hex() + "','hex'),'UTF8')"


class Article(HTMLParser):
    """Save visible article text and link targets, excluding the surrounding site."""

    def __init__(self, url):
        super().__init__()
        self.url = url
        self.active = False
        self.found = 0
        self.parts = []

    def handle_starttag(self, tag, attrs):
        if tag == "article":
            self.active = True
            self.found += 1
        if self.active and tag in ("p", "h1", "h2", "h3", "li", "div", "br"):
            self.parts.append("\n")
        if self.active and tag == "a":
            target = dict(attrs).get("href")
            if target:
                self.parts.append(" [" + urljoin(self.url, target) + "] ")

    def handle_endtag(self, tag):
        if tag == "article":
            self.active = False

    def handle_data(self, data):
        if self.active:
            self.parts.append(data)

    def snapshot(self, body):
        self.feed(body)
        lines = [" ".join(line.split()) for line in "".join(self.parts).splitlines()]
        text = "\n".join(line for line in lines if line)
        if self.found != 1 or len(text) < 200:
            raise ValueError("The publisher article could not be identified")
        return (text + "\n").encode()


def fetch(url):
    response = subprocess.run(
        [
            "curl",
            "--fail",
            "--silent",
            "--show-error",
            "--location",
            "--proto",
            "=https",
            "--proto-redir",
            "=https",
            "--max-time",
            "30",
            "--max-filesize",
            "3000000",
            url,
        ],
        capture_output=True,
        check=True,
    )
    if url.endswith(".md"):
        return normalize_markdown(response.stdout)
    return Article(url).snapshot(response.stdout.decode("utf-8"))


def normalize_markdown(data):
    return (
        "\n".join(line.rstrip() for line in data.decode("utf-8").splitlines()).strip()
        + "\n"
    ).encode()


def documents(policy):
    return [policy, *policy.get("additional_documents", [])]


def reviewed_content(policy):
    excluded = {"review_level", "reviewer", "review_date", "review_fingerprint"}
    terms = {key: value for key, value in policy.items() if key not in excluded}
    return digest(json.dumps(terms, sort_keys=True, ensure_ascii=False).encode())


def policy_from_file(key):
    if not re.fullmatch(r"[a-z][a-z0-9-]*", key):
        raise ValueError("Invalid source terms key")
    policy = json.loads((TERMS / (key + ".json")).read_text())
    if any(
        digest((TERMS / doc["saved_copy"]).read_bytes()) != doc["sha256"]
        for doc in documents(policy)
    ):
        raise ValueError(f"Source terms copy checksum mismatch for {key}")
    if policy["review_level"] in ("founder", "legal") and policy.get(
        "review_fingerprint"
    ) != reviewed_content(policy):
        raise ValueError(f"Source policy changed after its recorded review: {key}")
    if policy["key"] != key:
        raise ValueError(f"Source terms copy or identifier mismatch for {key}")
    return policy


def mirror(db=None):
    statements = ["BEGIN;"]
    for path in sorted(TERMS.glob("*.json")):
        policy = policy_from_file(path.stem)
        value = sql_text(json.dumps(policy, sort_keys=True))
        statements.append(
            f"""INSERT INTO core.source_terms(terms_key,policy)
          VALUES ({sql_text(path.stem)},{value}::jsonb) ON CONFLICT(terms_key)
          DO UPDATE SET policy=excluded.policy WHERE core.source_terms.policy IS DISTINCT FROM excluded.policy;"""
        )
    psql("\n".join(statements + ["COMMIT;"]), db)


def require(key, db=None, *, limit=30, local_sample=True):
    if key in {"fec", "irs"}:
        try:
            policy = policy_from_file(key)
        except (ValueError, OSError):
            flag(key, "manifest unavailable or changed", db)
            raise
        matches = psql(
            "SELECT policy="
            + sql_text(json.dumps(policy))
            + "::jsonb FROM core.source_terms WHERE terms_key="
            + sql_text(key),
            db,
        )
        if matches.stdout.strip() != "t":
            flag(key, "manifest differs from database", db)
            raise ValueError(f"{key}: source terms mirror requires review")
    if type(limit) is not int or limit < 1 or type(local_sample) is not bool:
        raise ValueError("A positive sample bound and explicit local scope are required")
    psql(f"SELECT core.require_import_scope({sql_text(key)},{limit},{str(local_sample).lower()})", db)


def check(key, db=None, fetcher=fetch):
    policy = policy_from_file(key)
    if key == "synthetic":
        return
    for doc in documents(policy):
        try:
            current = digest(fetcher(doc["terms_url"]))
        except (ValueError, OSError, subprocess.SubprocessError):
            flag(key, "unavailable", db)
            raise
        if current != doc["sha256"]:
            flag(key, current, db)
            raise ValueError(f"{key}: terms changed; source withheld pending review")


def flag(key, observed, db):
    psql(
        "UPDATE core.source_terms SET flagged=true,observed_digest="
        + sql_text(observed)
        + " WHERE terms_key="
        + sql_text(key),
        db,
    )


def approve(key, reviewer):
    policy = policy_from_file(key)
    if key == "synthetic" or not reviewer.strip():
        raise ValueError("A named founder and a real source are required")
    if policy["review_level"] == "legal":
        raise ValueError("An existing legal review requires the legal review process")
    check(key)
    actual = policy["sha256"]
    policy.update(
        review_level="founder",
        reviewer=reviewer.strip(),
        review_date=datetime.now(timezone.utc).isoformat(),
    )
    policy["review_fingerprint"] = reviewed_content(policy)
    path = TERMS / (key + ".json")
    new = path.with_suffix(".json.new")
    with new.open("x") as stream:
        stream.write(json.dumps(policy, indent=2, ensure_ascii=False) + "\n")
    new.replace(path)
    mirror()
    psql(
        "UPDATE core.source_terms SET flagged=false,observed_digest=NULL WHERE terms_key="
        + sql_text(key)
        + " AND policy->>'sha256'="
        + sql_text(actual)
    )
    print(
        f"{key}: founder decision recorded. Commit the updated manifest to retain this decision."
    )


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("action", choices=["check", "approve"])
    parser.add_argument("source", nargs="?", choices=["fec", "irs"])
    parser.add_argument("--reviewer")
    args = parser.parse_args()
    if args.action == "approve":
        if not args.source or not args.reviewer:
            parser.error("approve requires a source and --reviewer")
        approve(args.source, args.reviewer)
    else:
        failures = []
        for key in [args.source] if args.source else ["fec", "irs"]:
            try:
                check(key)
                print(f"{key}: saved terms match")
            except (ValueError, OSError, subprocess.SubprocessError) as error:
                failures.append(str(error))
        if failures:
            raise SystemExit("\n".join(failures))


if __name__ == "__main__":
    main()
