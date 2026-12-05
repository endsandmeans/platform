"""Minimize synthetic filing participants before any field reaches PostgreSQL."""

import argparse
import hmac
import json
import os
import re
import sys
import unicodedata
from datetime import date
from decimal import Decimal, InvalidOperation
from uuid import UUID

from scripts.db import writer

PUBLIC_FIELDS = {"committee", "line", "day", "role", "entity_type"}
INDIVIDUAL_ROLES = {"treasurer", "custodian", "bank", "expenditure_payee", "disbursement_payee", "contributor"}
ORGANIZATION_ROLES = {"bank", "expenditure_payee", "disbursement_payee"}
IDENTIFIERS = {
    "FEC committee ID": r"C[0-9]{8}",
    "FEC candidate ID": r"[HSP][A-Z0-9]{8}",
    "IRS EIN": r"[0-9]{9}",
    "SEC CIK": r"[0-9]{10}",
}


def normalized(value):
    if not isinstance(value, str):
        raise ValueError("Missing filed matching field")
    clean = " ".join(unicodedata.normalize("NFKC", value).casefold().split())
    if not clean:
        raise ValueError("Empty filed matching field")
    return clean


def grouping_code(secret, domain, fields):
    if not isinstance(secret, bytes) or len(secret) < 32:
        raise ValueError("A private key of at least 32 bytes is required")
    message = json.dumps(["v1", domain, *map(normalized, fields)],
                         ensure_ascii=False, separators=(",", ":")).encode()
    return hmac.digest(secret, message, "sha256")


def allowed(record, fields):
    if record.keys() != PUBLIC_FIELDS | set(fields):
        raise ValueError("Unexpected or missing filed fields")


def private_line(record, secret):
    role, kind = record["role"], record["entity_type"]
    if kind == "organization" and role in ORGANIZATION_ROLES:
        allowed(record, ("namespace", "identifier"))
        namespace, identifier = record["namespace"], record["identifier"]
        if not isinstance(namespace, str) or not isinstance(identifier, str):
            raise ValueError("Invalid publisher organization identifier")
        pattern = IDENTIFIERS.get(namespace)
        if re.fullmatch(r"State registration:[A-Z]{2}", namespace):
            pattern = r"[A-Z0-9][A-Z0-9-]{0,39}"
        if not pattern or not re.fullmatch(pattern, identifier):
            raise ValueError("Invalid publisher organization identifier")
        return None, (namespace, identifier), None, None

    if role == "address" and kind == "address":
        fields, domain = ["address"], "address"
    elif kind == "individual" and role in INDIVIDUAL_ROLES:
        fields, domain = (["name", "zip", "employer"], "contributor") if role == "contributor" else (["name"], "individual")
    else:
        raise ValueError("Unsupported publisher role or entity type")
    amount = currency = None
    if role == "contributor":
        allowed(record, [*fields, "amount", "currency"])
        try:
            amount = Decimal(record["amount"])
        except (InvalidOperation, TypeError):
            raise ValueError("Invalid filed amount") from None
        currency = record["currency"]
        if not amount.is_finite() or not isinstance(record["amount"], (Decimal, str, int)):
            raise ValueError("Invalid filed amount")
        if not isinstance(currency, str) or not re.fullmatch(r"[A-Z]{3}", currency):
            raise ValueError("Invalid filed currency")
    else:
        allowed(record, fields)
    return grouping_code(secret, domain, [record[k] for k in fields]), None, amount, currency


def ingest_synthetic(connection, source_id, records, secret, key_version):
    if type(key_version) is not int or not 0 < key_version < 2147483648:
        raise ValueError("Invalid private key version")
    source_id = UUID(str(source_id))
    with connection.transaction():
        for record in records:
            code, organization, amount, currency = private_line(record, secret)
            committee = UUID(str(record["committee"]))
            filed_day = date.fromisoformat(record["day"])
            line = record["line"]
            if type(line) is not int or not 0 < line < 2147483648:
                raise ValueError("Invalid public filing locator")
            if organization:
                connection.execute("SET LOCAL ROLE em_demo_reader")
                matches = connection.execute("""SELECT DISTINCT entity_id FROM api.entity_identifier
                    WHERE namespace=%s AND identifier=%s""", organization).fetchall()
                connection.execute("RESET ROLE")
                if len(matches) != 1:
                    raise ValueError("Organization identifier has no unique eligible match")
                organization = matches[0][0]
            # The citation must resolve to a matching minimized line in the
            # immutable source. Never send the keyed input or raw text to SQL.
            documented = connection.execute("""SELECT FROM core.source_record s
                CROSS JOIN LATERAL jsonb_to_recordset(s.original->'lines')
                    l(n integer,committee uuid,role text,organization uuid,amount numeric,currency text)
                WHERE s.dataset='synthetic' AND s.id=%s AND s.filed_on=%s
                  AND (l.n,l.committee,l.role,l.organization,l.amount,l.currency)
                      IS NOT DISTINCT FROM (%s::int,%s::uuid,%s,%s::uuid,%s::numeric,%s)""",
                (source_id, filed_day, line, committee, record["role"], organization, amount, currency)).fetchone()
            if documented is None:
                raise ValueError("Missing matching public filing line")
            args = (source_id, line, committee, filed_day, record["role"],
                    key_version if code else None, code, organization, amount, currency)
            inserted = connection.execute("""INSERT INTO core.participant_line
                VALUES ('synthetic',%s,%s,%s,%s,%s,%s,%s,%s,%s,%s)
                ON CONFLICT DO NOTHING RETURNING line_no""", args).fetchone()
            if inserted is None:
                same = connection.execute("""SELECT FROM core.participant_line
                    WHERE dataset='synthetic' AND source_id=%s AND line_no=%s
                    AND (committee_id,filed_day,role,key_version,private_code,organization_id,amount,currency)
                    IS NOT DISTINCT FROM (%s::uuid,%s::date,%s,%s::int,%s::bytea,%s::uuid,%s::numeric,%s)""", args).fetchone()
                if same is None:
                    raise ValueError("Existing filing line disagrees with this replay")
            else:
                connection.execute("SET LOCAL ROLE em_demo_reader")
                visible = connection.execute("""SELECT FROM api.participant_locator
                    WHERE source_id=%s AND line_no=%s""", (source_id, line)).fetchone()
                connection.execute("RESET ROLE")
                if visible is not None:
                    connection.execute("""INSERT INTO core.fact_release(dataset,source_id,fact_key)
                        VALUES ('synthetic',%s,%s) ON CONFLICT DO NOTHING""", (source_id, f"participant/{line}"))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source", type=UUID, required=True)
    parser.add_argument("--key-version", type=int, required=True)
    args = parser.parse_args()
    try:
        secret = bytes.fromhex(os.environ["EM_PARTICIPANT_KEY"])
        if len(secret) < 32:
            raise ValueError
        content = sys.stdin.buffer.read(4_194_305)
        if len(content) > 4_194_304:
            raise ValueError
        records = json.loads(content, parse_float=Decimal)
        if not isinstance(records, list):
            raise ValueError
        with writer() as connection:
            ingest_synthetic(connection, args.source, records, secret, args.key_version)
    except (ValueError, RuntimeError, KeyError, TypeError, AttributeError, OverflowError):
        # Database diagnostics and parsing exceptions may quote an input field.
        parser.exit(1, "Filing rejected. Check the synthetic source, field allowlist and key version.\n")
    print(f"Accepted {len(records)} synthetic filing lines.")


if __name__ == "__main__":
    main()
