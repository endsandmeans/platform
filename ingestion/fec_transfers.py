"""Import a checksum-pinned, organization-only FEC committee transfer sample."""

import argparse
from collections import Counter
from dataclasses import dataclass
from datetime import date
from decimal import Decimal
import hashlib
import json
from pathlib import Path
import re
import tempfile
from urllib.parse import urlencode
from uuid import NAMESPACE_URL, uuid5
import zipfile

from ingestion.publication_time import stamp_new_official_facts
from ingestion.source_terms import require
from ingestion.source_http import download, fetch_bytes
from ingestion.reconciliation import ParsedRows, mismatched_controls, publisher_row_count, require_matched_controls
from ingestion.staging import copy_batch
from scripts.db import writer, ROOT

MANIFEST = json.loads(
    Path(__file__).with_name("fec_transfers_manifest.json").read_text()
)
SAMPLE_SIZE = 30
SAMPLE_RULE = "v1: eligible 2017–2018 24G electronic rows, unique filer/transaction, first 30 by SHA-256(FEC:SUB_ID), current filing and exact Schedule B item confirmed"


def checksum(path):
    with path.open("rb") as file:
        return hashlib.file_digest(file, "sha256").hexdigest()


def verify_file(path, expected):
    if checksum(path) != expected:
        raise ValueError(
            "FEC source checksum changed. Review the revision before importing."
        )


def source_rows(path, member, width):
    with zipfile.ZipFile(path) as archive, archive.open(member) as source:
        for row in source:
            fields = row.rstrip(b"\r\n").split(b"|")
            if len(fields) != width:
                raise ValueError(f"Unexpected FEC layout in {member}")
            yield fields


def committees(path):
    result = {}
    for fields in source_rows(path, "cm.txt", 15):
        key = fields[0].decode("ascii")
        name = fields[1].decode("utf-8").strip()
        if not re.fullmatch(r"C[0-9]{8}", key) or key in result:
            raise ValueError("Invalid or repeated FEC committee master identity")
        if not name:
            continue
        result[key] = (name, fields[9].decode("ascii"))
    return result


@dataclass(frozen=True)
class Transfer:
    payer: str
    payee: str
    booked: date
    amount: int
    image: str
    transaction: str
    filing: int
    sub_id: str


def candidate(fields, register):
    # Organization and memo gates precede parsing. Names, addresses, employers,
    # occupations and memo contents are never retained from this file.
    if (
        fields[5] != b"24G"
        or fields[6] not in (b"COM", b"PAC", b"PTY")
        or fields[18].strip()
        or fields[19].strip()
    ):
        return None
    payer = fields[0].decode("ascii")
    payee = fields[15].decode("ascii")
    if payer == payee or payer not in register or payee not in register:
        return None
    if (
        not re.fullmatch(rb"[A-Za-z0-9_.-]{1,32}", fields[16])
        or not fields[17].isdigit()
        or int(fields[17]) < 1
    ):
        return None
    if (
        not re.fullmatch(rb"(?:[0-9]{11}|[0-9]{18})", fields[4])
        or not fields[20].isdigit()
    ):
        return None
    if (
        not fields[14].isdigit()
        or int(fields[14]) <= 0
        or not re.fullmatch(rb"[0-9]{8}", fields[13])
    ):
        return None
    raw = fields[13]
    try:
        booked = date(int(raw[4:]), int(raw[:2]), int(raw[2:4]))
    except ValueError:
        return None
    if booked.year not in (2017, 2018):
        return None
    return Transfer(
        payer,
        payee,
        booked,
        int(fields[14]),
        fields[4].decode(),
        fields[16].decode(),
        int(fields[17]),
        fields[20].decode(),
    )


def sample(transactions, register, parsed=None):
    parsed = parsed or ParsedRows()
    eligible = []
    for fields in parsed.observe(source_rows(transactions, "itoth.txt", 21)):
        item = candidate(fields, register)
        if item:
            eligible.append(item)
    # A reversal or alternate version can fall outside the eligibility filter.
    # Check identities against all rows before ranking candidates.
    keys = {(t.payer.encode(), t.transaction.encode()) for t in eligible}
    counts = Counter()
    for fields in source_rows(transactions, "itoth.txt", 21):
        key = fields[0], fields[16]
        if key in keys:
            counts[key] += 1
    eligible = [
        t for t in eligible if counts[t.payer.encode(), t.transaction.encode()] == 1
    ]
    if len({t.sub_id for t in eligible}) != len(eligible):
        raise ValueError("FEC row identity is not unique")

    def rank(t):
        return hashlib.sha256(("FEC:" + t.sub_id).encode()).digest(), t.sub_id

    return len(eligible), sorted(eligible, key=rank)[:SAMPLE_SIZE]


FILING_FIELDS = (
    "file_number",
    "committee_id",
    "is_amended",
    "most_recent_file_number",
    "amendment_chain",
    "receipt_date",
    "coverage_start_date",
    "coverage_end_date",
    "form_type",
)


def api_page(endpoint, query):
    return json.loads(fetch_bytes(endpoint + "?" + query), parse_float=Decimal)


def filing_snapshot(selected, *, with_controls=False):
    numbers = sorted({t.filing for t in selected})
    if not numbers:
        return []
    query = urlencode(
        {"file_number": numbers, "per_page": 100, "api_key": "DEMO_KEY"}, doseq=True
    )
    payload = api_page(MANIFEST["filings"]["url"], query)
    if payload["pagination"]["pages"] > 1:
        raise ValueError("Filing-status response exceeds the bounded page")
    result = []
    for row in payload["results"]:
        selected_fields = {field: row[field] for field in FILING_FIELDS}
        if with_controls:
            value = row.get("total_disbursements")
            selected_fields["total_disbursements"] = None if value is None else str(value)
        result.append(selected_fields)
    if any(row["file_number"] not in numbers for row in result):
        raise ValueError("Filing-status response includes unrequested records")
    if len({row["file_number"] for row in result}) != len(result):
        raise ValueError("Conflicting filing-status records")
    return sorted(result, key=lambda row: row["file_number"])


def snapshot_digest(snapshot):
    return hashlib.sha256(
        json.dumps(snapshot, sort_keys=True, separators=(",", ":")).encode()
    ).hexdigest()


def current_filing(item, filing):
    if (
        not filing
        or filing["committee_id"] != item.payer
        or filing["file_number"] != item.filing
    ):
        return False
    if (
        filing["is_amended"] is not False
        or filing["most_recent_file_number"] != item.filing
    ):
        return False
    start = filing["coverage_start_date"]
    end = filing["coverage_end_date"]
    chain = filing["amendment_chain"]
    return bool(
        start
        and end
        and chain
        and item.filing in chain
        and filing["receipt_date"]
        and start[:10] <= item.booked.isoformat() <= end[:10]
    )


ITEM_FIELDS = (
    "committee_id",
    "recipient_committee_id",
    "file_number",
    "transaction_id",
    "image_number",
    "disbursement_date",
    "disbursement_amount",
    "memoed_subtotal",
    "sub_id",
    "line_number",
)


def detail_snapshot(selected):
    if not selected:
        return []
    requested = {(t.payer, t.filing, t.transaction, t.image) for t in selected}
    query = urlencode(
        {
            "two_year_transaction_period": 2018,
            "image_number": sorted({t.image for t in selected}),
            "recipient_committee_id": sorted({t.payee for t in selected}),
            "per_page": 100,
            "api_key": "DEMO_KEY",
        },
        doseq=True,
    )
    data = api_page(MANIFEST["disbursements"]["url"], query)
    if data["pagination"]["pages"] > 1:
        raise ValueError("Disbursement verification exceeds one bounded page")
    items = []
    for record in data["results"]:
        identity = (
            record["committee_id"],
            record["file_number"],
            record["transaction_id"],
            record["image_number"],
        )
        if identity not in requested:
            continue
        row = {field: record[field] for field in ITEM_FIELDS}
        amount = row["disbursement_amount"]
        row["disbursement_amount"] = None if amount is None else str(amount)
        items.append(row)
    return sorted(
        items, key=lambda r: (r["file_number"], r["transaction_id"], r["sub_id"])
    )


def verified_records(selected, filings, details):
    by_file = {r["file_number"]: r for r in filings}
    by_item = {}
    for r in details:
        key = (
            r["committee_id"],
            r["file_number"],
            r["transaction_id"],
            r["image_number"],
        )
        by_item.setdefault(key, []).append(r)
    result = []
    for t in selected:
        filing = by_file.get(t.filing)
        if not current_filing(t, filing):
            continue
        matches = by_item.get((t.payer, t.filing, t.transaction, t.image), [])
        if len(matches) != 1:
            continue
        r = matches[0]
        if r["recipient_committee_id"] != t.payee or r["memoed_subtotal"] is not False:
            continue
        if (
            not r["disbursement_date"]
            or r["disbursement_date"][:10] != t.booked.isoformat()
            or r["disbursement_amount"] is None
        ):
            continue
        exact = Decimal(r["disbursement_amount"])
        if (
            not exact.is_finite()
            or exact <= 0
            or exact != exact.quantize(Decimal("0.01"))
            or abs(exact - t.amount) >= 1
        ):
            continue
        result.append((t, filing, r, exact.quantize(Decimal("0.01"))))
    return result


def uid(key):
    return str(uuid5(NAMESPACE_URL, key))


def build_payload(register, eligible, selected, filings, details, config):
    hashes = {
        k: config[k]["sha256"]
        for k in ("transactions", "committees", "filings", "disbursements")
    }
    release = snapshot_digest([SAMPLE_RULE, hashes])
    docs = {}
    orgs = {}
    transfers = []

    def document(
        key, url, original, identity, checksum, extraction, transformation, filed=None
    ):
        identifier = uid("FEC source:" + key + ":" + identity)
        docs[identifier] = {
            "id": identifier,
            "source_key": key,
            "url": url,
            "original": original,
            "checksum": checksum,
            "extraction": extraction,
            "transformation": transformation,
            "filed_on": filed,
        }
        return identifier

    def organization(key):
        if key not in orgs:
            name, kind = register[key]
            source = document(
                "2018 committee master " + key,
                config["committees"]["url"],
                {"CMTE_ID": key, "CMTE_NM": name, "CMTE_TP": kind},
                hashes["committees"],
                hashes["committees"],
                "Committee master row",
                "Cycle-matched registered name and committee type.",
            )
            orgs[key] = {
                "id": uid("FEC committee ID:" + key),
                "identifier": key,
                "name": name,
                "source_id": source,
            }
        return orgs[key]

    for transfer, filing, item, amount in verified_records(selected, filings, details):
        payer = organization(transfer.payer)
        payee = organization(transfer.payee)
        tx_key = (
            f"{transfer.payer}:{min(filing['amendment_chain'])}:{transfer.transaction}"
        )
        business_key = uid("FEC Schedule B:" + tx_key)
        common = {
            "CMTE_ID": transfer.payer,
            "OTHER_ID": transfer.payee,
            "IMAGE_NUM": transfer.image,
            "FILE_NUM": str(transfer.filing),
            "TRAN_ID": transfer.transaction,
            "TRANSACTION_DT": transfer.booked.isoformat(),
            "TRANSACTION_TP": "24G",
        }
        bulk = document(
            "2018 OTH row " + transfer.sub_id,
            config["transactions"]["url"],
            {
                **common,
                "BULK_AMOUNT_USD": str(transfer.amount),
                "SUB_ID": transfer.sub_id,
            },
            hashes["transactions"],
            hashes["transactions"],
            "Committee-to-committee bulk record",
            "Selected 24G outgoing transfers. The bulk amount is reported in whole dollars.",
        )
        evidence = {
            **common,
            "SCHEDULE_B_SUB_ID": str(item["sub_id"]),
            "DISBURSEMENT_USD": str(amount),
            "ORIGINAL_FILE_NUM": str(min(filing["amendment_chain"])),
            "VERIFIED_FILE_NUM": str(filing["most_recent_file_number"]),
            "FILING_SNAPSHOT_SHA256": hashes["filings"],
            "DISBURSEMENT_SNAPSHOT_SHA256": hashes["disbursements"],
        }
        primary = document(
            "Schedule B " + tx_key,
            "https://docquery.fec.gov/cgi-bin/fecimg/?" + transfer.image,
            evidence,
            snapshot_digest(
                [item, filing, bulk, hashes["filings"], hashes["disbursements"]]
            ),
            None,
            "Current electronic Schedule B item",
            "Matched filer, payee, filing number, transaction ID, image and date. Amount from the itemized disbursement.",
            filing["receipt_date"][:10],
        )
        transfers.append(
            {
                "id": uid(business_key + ":" + release),
                "claim_key": business_key,
                "payer": payer["id"],
                "payee": payee["id"],
                "primary_id": primary,
                "bulk_id": bulk,
                "locator": f"Image {transfer.image}; Schedule B line {item['line_number']}; transaction {transfer.transaction}",
                "bulk_locator": "itoth.txt, SUB_ID " + transfer.sub_id,
                "transaction_key": tx_key,
                "amount": str(amount),
                "booked": transfer.booked.isoformat(),
            }
        )
    return {
        "documents": list(docs.values()),
        "organizations": list(orgs.values()),
        "transfers": transfers,
        "eligible": eligible,
        "sampled": len(selected),
        "hashes": hashes,
        "digest": release,
        "terms_key": config["terms_key"],
        "rule": SAMPLE_RULE,
        "namespace": "FEC Schedule B 2017-2018 24G",
        "limitations": "A reported committee transfer does not establish the original funding source, intent or campaign participation. Verified against the pinned filing-status and item snapshots.",
        **{k: config[k] for k in ("source", "publisher", "period", "jurisdiction", "filing_jurisdiction_version")},
    }


def ingest(transactions, master, filings=None, details=None, db=None, config=None):
    config = MANIFEST if config is None else config
    require(config["terms_key"], db, limit=SAMPLE_SIZE)
    verify_file(transactions, config["transactions"]["sha256"])
    verify_file(master, config["committees"]["sha256"])
    register = committees(master)
    parsed = ParsedRows()
    file_count = publisher_row_count(transactions, config["controls"]["archive_member"])
    eligible, selected = sample(transactions, register, parsed)
    raw_filings = filing_snapshot(selected, with_controls=True) if filings is None else filings
    filing_rows = [{k: row[k] for k in FILING_FIELDS} for row in raw_filings]
    summaries = [{"file_number": row["file_number"], "total_disbursements": row["total_disbursements"]}
                 for row in raw_filings if "total_disbursements" in row]
    if summaries and config.get("filing_controls_sha256") and snapshot_digest(summaries) != config["filing_controls_sha256"]:
        raise ValueError("FEC filing control snapshot changed. Review the scope before importing.")
    items = detail_snapshot(selected) if details is None else details
    for records, key in [(filing_rows, "filings"), (items, "disbursements")]:
        if snapshot_digest(records) != config[key]["sha256"]:
            raise ValueError(
                f"FEC {key} snapshot changed. Review the new version before importing."
            )
    matched = verified_records(selected, filing_rows, items)
    expected_usd = sum((Decimal(row["disbursement_amount"]) for _, _, row, _ in matched), Decimal(0))
    payload = build_payload(register, eligible, selected, filing_rows, items, config)
    groups = {key: payload[key] for key in ("documents", "organizations", "transfers")}
    groups["release"] = [
        {key: value for key, value in payload.items() if key not in groups}
    ]
    with writer(db) as connection:
        connection.execute("SELECT pg_advisory_xact_lock(21873005)")
        connection.execute(
            "SELECT core.require_import_scope(%s,%s,true)",
            (config["terms_key"], SAMPLE_SIZE),
        )
        previous = connection.execute(
            "SELECT 1 FROM core.connector_snapshot WHERE (source,period,digest)=(%s,%s,%s)",
            (payload["source"], payload["period"], payload["digest"]),
        ).fetchone()
        if previous is None:
            copy_batch(
                connection, groups, Path(__file__).with_name("fec_transfer_import.sql")
            )
        connection.execute(
            "SELECT core.reconcile_official_import(%s,%s,%s,%s,%s,%s,%s,%s,%s::jsonb)",
            (config["source"], config["transactions"]["sha256"], SAMPLE_RULE, payload["digest"],
             file_count, parsed.count, len(matched), expected_usd, json.dumps(summaries)),
        )
        stamp_new_official_facts(connection)
        failures = mismatched_controls(connection, config["source"], payload["digest"])
    require_matched_controls(failures)
    return eligible, len(selected), len(payload["transfers"])


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    for key in ("transactions", "committees", "filings", "disbursements"):
        parser.add_argument(
            "--" + key,
            type=Path,
            help="Use a local copy of the reviewed source snapshot",
        )
    args = parser.parse_args()
    require(MANIFEST["terms_key"],limit=SAMPLE_SIZE)
    folder = ROOT / ".scratch" / "ingestion"
    folder.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=folder) as temporary:
        paths = []
        for key in ("transactions", "committees"):
            path = getattr(args, key)
            if path is None:
                path = Path(temporary) / (key + ".zip")
                download(MANIFEST[key]["url"], path)
            paths.append(path)
        snapshots = [
            json.loads(path.read_text()) if path else None
            for path in (args.filings, args.disbursements)
        ]
        eligible, sampled, verified = ingest(*paths, *snapshots)
    print(
        f"FEC committee transfers: {verified} verified from {sampled} sampled, {eligible} eligible"
    )


if __name__ == "__main__":
    main()
