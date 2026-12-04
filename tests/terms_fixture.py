"""Policy for generated records in a disposable database. Never approve real sources."""

import json
import re
from ingestion.source_terms import policy_from_file, sql_text
from scripts.db import psql


def install(db, source):
    if not re.fullmatch(r"em_(test|fec)_[a-f0-9]{32}", db):
        raise ValueError("Test terms require a disposable database")
    key = "fixture-" + source
    policy = dict(
        policy_from_file(source),
        key=key,
        scope="Generated test rows only",
        review_level="founder",
        reviewer="Fixture reviewer",
        review_date="2000-01-01",
        requires_legal_review=False,
        allow_export=False,
        allow_redistribution=False,
    )
    psql(
        f"INSERT INTO core.source_terms(terms_key,policy) VALUES ({sql_text(key)},{sql_text(json.dumps(policy))}::jsonb) ON CONFLICT DO NOTHING",
        db,
    )
    return key
