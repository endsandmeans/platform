"""Policy for generated records in a disposable database. Never approve real sources."""

import re
from ingestion.source_terms import policy_from_file
from psycopg.types.json import Jsonb
from scripts.db import writer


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
    with writer(db) as connection:
        connection.execute(
            "INSERT INTO core.source_terms(terms_key,policy) VALUES (%s,%s) ON CONFLICT DO NOTHING",
            (key, Jsonb(policy)),
        )
    return key
