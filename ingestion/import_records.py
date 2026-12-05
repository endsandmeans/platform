"""Import a bounded organization register from an exact official file revision."""
import argparse
import csv
import hashlib
import heapq
import io
import json
from pathlib import Path
import re
import tempfile
from uuid import NAMESPACE_URL, uuid5
import zipfile

from scripts.db import writer, ROOT
from ingestion.publication_time import stamp_new_official_facts
from ingestion.reconciliation import ParsedRows, mismatched_controls, publisher_row_count, require_matched_controls
from ingestion.staging import copy_batch
from ingestion.source_terms import require
from ingestion.source_http import download

MANIFEST = json.loads((Path(__file__).with_name("manifests.json")).read_text())
SAMPLE_RULE = "v1: first 30 by SHA-256(source:record-id), then record ID"
LIMIT = 30


def records(source, path, parsed=None):
    parsed = parsed or ParsedRows()
    if source == "fec":
        with zipfile.ZipFile(path) as archive, archive.open("cm.txt") as raw:
            for line in parsed.observe(csv.reader(io.TextIOWrapper(raw, encoding="utf-8"), delimiter="|", quoting=csv.QUOTE_NONE)):
                if len(line) != 15 or not re.fullmatch(r"C\d{8}", line[0]):
                    raise ValueError("Unexpected committee master layout")
                if line[1].strip():
                    yield line[0], line[0], line[1].strip(), {"CMTE_ID":line[0],"CMTE_NM":line[1],"CMTE_TP":line[9]}
    else:
        with path.open(encoding="utf-8-sig", newline="") as file:
            rows = csv.DictReader(file)
            fields = ("OBJECT_ID","EIN","TAXPAYER_NAME","RETURN_TYPE","TAX_PERIOD","SUB_DATE")
            if not set(fields) <= set(rows.fieldnames or ()):
                raise ValueError("Unexpected filing index layout")
            for row in parsed.observe(rows):
                if row["RETURN_TYPE"] != "990" or not row["TAXPAYER_NAME"].strip():
                    continue
                if not re.fullmatch(r"\d{9}",row["EIN"]) or not row["OBJECT_ID"].isdigit():
                    raise ValueError("Invalid organization or filing identifier")
                yield row["OBJECT_ID"],row["EIN"],row["TAXPAYER_NAME"].strip(),{k:row[k] for k in fields}


def sample(source, file, parsed=None):
    count = 0
    def ranked():
        nonlocal count
        for record in records(source,file,parsed):
            count += 1
            key = hashlib.sha256(f"{source}:{record[0]}".encode()).hexdigest()
            yield key,record
    selected = heapq.nsmallest(LIMIT, ranked(),key=lambda item:(item[0],item[1][0]))
    return count,[record for _,record in selected]


def normalized(source, cfg, selected, digest):
    for position, (key, identifier, name, original) in enumerate(selected):
        entity_id = uuid5(NAMESPACE_URL, cfg["namespace"] + ":" + identifier)
        filing_id = uuid5(NAMESPACE_URL, cfg["publisher"] + ":entry:" + key)
        claim_key = uuid5(NAMESPACE_URL, str(entity_id) + ":listed:" + str(filing_id))
        is_return = source == "irs"
        yield {
            "sample_position": position, "source_key": key, "identifier": identifier, "name": name, "original": original,
            "entity_id": str(entity_id), "filing_id": str(filing_id), "claim_key": str(claim_key),
            "claim_id": str(uuid5(NAMESPACE_URL, str(claim_key) + ":" + digest)),
            "record_id": str(uuid5(NAMESPACE_URL, cfg["url"] + ":" + key + ":" + digest)),
            "filing_kind": "filing" if is_return else "registration",
            "filing_name": ("Form 990 filing " if is_return else "Committee registration ") + key,
            "predicate": "identified_in_filing" if is_return else "listed_in_register",
        }


def ingest(source, file, db=None):
    cfg = MANIFEST[source]
    terms = cfg["terms_key"]
    require(terms, db, limit=LIMIT)
    with file.open("rb") as stream:
        digest = hashlib.file_digest(stream, "sha256").hexdigest()
    if digest != cfg["sha256"]:
        raise ValueError(
            "Archive checksum changed. Review the source revision and update its manifest."
        )
    parsed = ParsedRows()
    file_count = publisher_row_count(file, cfg["controls"]["archive_member"])
    count, selected = sample(source, file, parsed)
    metadata = {
        **cfg,
        "source": source,
        "digest": digest,
        "eligible": count,
        "rule": SAMPLE_RULE,
    }
    with writer(db) as connection:
        copy_batch(
            connection,
            {
                "release": [metadata],
                "records": normalized(source, cfg, selected, digest),
            },
            Path(__file__).with_name("register_import.sql"),
        )
        connection.execute(
            "SELECT core.reconcile_official_import(%s,%s,%s,%s,%s,%s,%s)",
            (source, digest, SAMPLE_RULE, digest, file_count, parsed.count, len(selected)),
        )
        stamp_new_official_facts(connection)
        failures = mismatched_controls(connection, source, digest)
    require_matched_controls(failures)
    return len(selected), count


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source",choices=MANIFEST)
    parser.add_argument("--file",type=Path,help="Use an existing file with the pinned SHA-256")
    args=parser.parse_args()
    require(MANIFEST[args.source]["terms_key"],limit=LIMIT)
    folder=ROOT / ".scratch" / "ingestion"
    folder.mkdir(parents=True,exist_ok=True)
    with tempfile.TemporaryDirectory(dir=folder) as tmp:
        path=args.file or Path(tmp)/"archive"
        if not args.file:
            download(MANIFEST[args.source]["url"], path)
        n,total=ingest(args.source,path)
        print(f"{args.source}: {n} selected from {total} eligible records")


if __name__ == "__main__":
    main()
