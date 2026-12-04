"""Import a bounded organization register from an exact official file revision."""
import argparse
import csv
import hashlib
import heapq
import io
import json
from pathlib import Path
import re
import subprocess
import tempfile
from uuid import NAMESPACE_URL, uuid5
import zipfile

from scripts.db import ROOT, psql
from ingestion.source_terms import require

MANIFEST = json.loads((Path(__file__).with_name("manifests.json")).read_text())
SAMPLE_RULE = "v1: first 30 by SHA-256(source:record-id), then record ID"
LIMIT = 30


def records(source, path):
    if source == "fec":
        with zipfile.ZipFile(path) as archive, archive.open("cm.txt") as raw:
            for line in csv.reader(io.TextIOWrapper(raw, encoding="utf-8"), delimiter="|", quoting=csv.QUOTE_NONE):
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
            for row in rows:
                if row["RETURN_TYPE"] != "990" or not row["TAXPAYER_NAME"].strip():
                    continue
                if not re.fullmatch(r"\d{9}",row["EIN"]) or not row["OBJECT_ID"].isdigit():
                    raise ValueError("Invalid organization or filing identifier")
                yield row["OBJECT_ID"],row["EIN"],row["TAXPAYER_NAME"].strip(),{k:row[k] for k in fields}


def sample(source, file):
    count = 0
    def ranked():
        nonlocal count
        for record in records(source,file):
            count += 1
            key = hashlib.sha256(f"{source}:{record[0]}".encode()).hexdigest()
            yield key,record
    selected = heapq.nsmallest(LIMIT, ranked(),key=lambda item:(item[0],item[1][0]))
    return count,[record for _,record in selected]


def literal(value):
    # Pass untrusted text as hex bytes. No psql commands or SQL syntax from a file.
    return "convert_from(decode('" + value.encode().hex() + "','hex'),'UTF8')"


def ingest(source, file, db=None):
    cfg = MANIFEST[source]
    terms=cfg["terms_key"]
    require(terms,db,limit=LIMIT)
    with file.open("rb") as stream:
        digest = hashlib.file_digest(stream, "sha256").hexdigest()
    if digest != cfg["sha256"]:
        raise ValueError("Archive checksum changed. Review the source revision and update its manifest.")
    count, selected = sample(source,file)
    statements=["BEGIN;", "SELECT pg_advisory_xact_lock(21873005);",f"SELECT core.require_source_terms({literal(terms)});"]
    for key,identifier,name,original in selected:
        entity_id=uuid5(NAMESPACE_URL, cfg["namespace"]+":"+identifier)
        record_id=uuid5(NAMESPACE_URL, cfg["url"]+":"+key+":"+digest)
        raw=json.dumps(original,ensure_ascii=False,sort_keys=True)
        is_return = source == "irs"
        filing_id = uuid5(NAMESPACE_URL, cfg["publisher"]+":entry:"+key)
        claim_key = uuid5(NAMESPACE_URL, str(entity_id)+":listed:"+str(filing_id))
        claim_id = uuid5(NAMESPACE_URL, str(claim_key)+":"+digest)
        title = ("Form 990 filing " if is_return else "Committee registration ") + key
        predicate = "identified_in_filing" if is_return else "listed_in_register"
        statement = f"{name} is identified in {title}."
        statements.append(f"""
INSERT INTO core.alias(dataset,entity_id,name)
 SELECT dataset,id,name FROM core.entity WHERE dataset='public_record' AND id='{entity_id}' AND name<>{literal(name)}
 AND NOT EXISTS (SELECT FROM core.source_record WHERE dataset='public_record' AND id='{record_id}')
 ON CONFLICT DO NOTHING;
INSERT INTO core.entity(dataset,id,kind,name,publishable) VALUES
 ('public_record','{entity_id}','organization',{literal(name)},true)
 ON CONFLICT (dataset,id) DO UPDATE SET name=excluded.name WHERE core.entity.name<>excluded.name
 AND NOT EXISTS (SELECT FROM core.source_record WHERE dataset='public_record' AND id='{record_id}');
INSERT INTO core.external_id VALUES ('public_record',{literal(cfg['namespace'])},{literal(identifier)},'{entity_id}')
 ON CONFLICT DO NOTHING;
INSERT INTO core.source_record(dataset,id,publisher,source_key,version,original_url,retrieved_at,terms_key,
 record_cleared,source_kind,original,checksum_sha256,extraction,transformation)
 SELECT 'public_record','{record_id}',{literal(cfg['publisher'])},{literal(key)},
 coalesce(max(version),0)+1,{literal(cfg['url'])},now(),{literal(terms)},core.require_source_terms({literal(terms)}),'primary',
 {literal(raw)}::jsonb,'{digest}',{literal(cfg['record_type'])},'Allowlisted organization fields; archive SHA-256'
 FROM core.source_record WHERE dataset='public_record' AND publisher={literal(cfg['publisher'])}
 AND source_key={literal(key)} ON CONFLICT (dataset,id) DO NOTHING;
INSERT INTO core.entity_source VALUES ('public_record','{entity_id}','{record_id}') ON CONFLICT DO NOTHING;
INSERT INTO core.entity(dataset,id,kind,name,publishable) VALUES
 ('public_record','{filing_id}','{'filing' if is_return else 'registration'}',{literal(title)},true) ON CONFLICT DO NOTHING;
INSERT INTO core.entity_source VALUES ('public_record','{filing_id}','{record_id}') ON CONFLICT DO NOTHING;
INSERT INTO core.assertion(dataset,id,claim_key,revision,subject,predicate,object,classification,reviewed,
 statement,attribution,limitations,methodology,source_id,locator)
 SELECT 'public_record','{claim_id}','{claim_key}',s.version,'{entity_id}','{predicate}','{filing_id}',
 'documented',true,{literal(statement)},{literal(cfg['publisher'])},
 'Index or registration entry only. A transaction, objective or coordinated campaign requires separate evidence.',
 '1',s.id,{literal(key)} FROM core.source_record s WHERE s.dataset='public_record' AND s.id='{record_id}'
 ON CONFLICT (dataset,id) DO NOTHING;
INSERT INTO core.geography VALUES ('public_record','{claim_id}','United States','filing_jurisdiction')
 ON CONFLICT DO NOTHING;""")
    statements.append(f"""INSERT INTO core.import_run(dataset,source,period,jurisdiction,archive_sha256,
 sample_rule,eligible_count,selected_count,terms_key) VALUES ('public_record',{literal(source)},{literal(cfg['period'])},
 {literal(cfg['jurisdiction'])},'{digest}',{literal(SAMPLE_RULE)},{count},{len(selected)},{literal(terms)})
 ON CONFLICT DO NOTHING; COMMIT;""")
    psql("\n".join(statements),db)
    return len(selected),count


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
            subprocess.run(["curl","--fail","--silent","--show-error","--location","--proto","=https",
                            "--max-time","180","--max-filesize","120000000","--output",str(path),
                            MANIFEST[args.source]["url"]],check=True)
        n,total=ingest(args.source,path)
        print(f"{args.source}: {n} selected from {total} eligible records")


if __name__ == "__main__":
    main()
