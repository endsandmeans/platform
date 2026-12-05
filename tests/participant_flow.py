"""Exercise minimized participant records through the served profile, filing and export."""
import json
import secrets
from pathlib import Path
from urllib.request import urlopen
from uuid import uuid4

from ingestion.filing_participants import ingest_synthetic
from scripts.db import writer
from tests.test_data import uid


def check_participants(base, database, server_log):
    source_id = str(uuid4())
    committee = uid(18001)
    key = secrets.token_bytes(32)
    raw_name, raw_employer, raw_address = (uuid4().hex for _ in range(3))
    common = {"committee": committee, "day": "2025-05-10"}
    records = [dict(common, line=901, role="contributor", entity_type="individual",
                    name=raw_name, employer=raw_employer, zip="00000", amount="4.01", currency="GBP"),
               dict(common, line=902, role="address", entity_type="address", address=raw_address)]
    with writer(database) as c:
        documented = [{"n": r["line"], "committee": committee, "role": r["role"],
                       "amount": r.get("amount"), "currency": r.get("currency")} for r in records]
        c.execute("""INSERT INTO core.source_record(dataset,id,publisher,source_key,version,original_url,
            retrieved_at,published_on,filed_on,terms_key,record_cleared,source_kind,original,extraction,transformation)
            SELECT dataset,%s,publisher,'Synthetic HTTP intake',1,original_url,retrieved_at,published_on,filed_on,
                terms_key,record_cleared,source_kind,%s::jsonb,extraction,transformation FROM core.source_record WHERE id=%s""",
            (source_id, json.dumps({"lines": documented}), uid(18203)))
        ingest_synthetic(c, source_id, records, key, 7)
        codes = [code for code, in c.execute("SELECT encode(private_code,'hex') FROM core.participant_line WHERE source_id=%s", (source_id,))]
    sensitive = [raw_name, raw_employer, raw_address, key.hex(), *codes]
    for path, expected in [("/entity/" + committee, "4.01 GBP"),
                           ("/source/" + source_id, "participant-line-901"),
                           ("/api/v1/network?focus=" + committee, "relationships")]:
        with urlopen(base + path, timeout=30) as response:
            text = response.read().decode()
        assert expected in text
        assert all(value not in text for value in sensitive)
    logged = Path(server_log).read_text()
    assert all(value not in logged for value in sensitive)
    print("Participant profile, filing locator, synthetic export and server-log privacy checks passed")
