"""Exercise compiled beneficiary statements through the production reader."""
from contextlib import closing
import gzip
import json
import sqlite3
from urllib.error import HTTPError
from urllib.parse import urlsplit
from uuid import uuid4

from scripts.build_watch import build, directory
from scripts.db import psql, writer
from tests.http_flow import Page
from tests.test_suppression import decision
from tests.watch_flow import request


def compiled_beneficiaries(db, entity):
    root = directory(db)
    receipt = json.loads((root / "current.json").read_text())
    index = root / "-".join(receipt[key] for key in ("instance", "edition", "revision")) / "records.sqlite"
    with closing(sqlite3.connect(index.as_uri() + "?mode=ro", uri=True)) as connection:
        row = connection.execute("SELECT payload FROM profile_organization_overview WHERE organization=?",
                                 (entity,)).fetchone()
        return json.loads(gzip.decompress(row[0]))["beneficiaries"] if row else None


def check_beneficiaries(base, db, subject, counterpart):
    source = str(uuid4())
    filing_path = "/source/" + source
    statements = [f"Fictional watershed grant beneficiary statement {index}." for index in range(1, 13)]
    with writer(db) as connection:
        connection.execute("""
            INSERT INTO core.source_record(dataset,id,publisher,source_key,version,original_url,
                retrieved_at,published_on,terms_key,record_cleared,source_kind,original,extraction,transformation)
            SELECT 'synthetic',%s,'Fictional register bulletin','profile-beneficiary-check',1,
                'https://example.invalid/beneficiary-check','2025-05-07T12:00Z','2025-05-07',
                'synthetic',true,'secondary',jsonb_build_object('beneficiary_statements',
                jsonb_agg(jsonb_build_object('beneficiary_id',%s::text,'from_id',
                    CASE WHEN n=12 THEN %s::text ELSE %s::text END,
                    'relationship','potentially_benefits_from','statement',sentence) ORDER BY n)),
                'Authored beneficiary statements','Exact ordinance fields'
            FROM unnest(%s::text[]) WITH ORDINALITY entries(sentence,n)
        """, (source, subject, subject, counterpart, statements))

    def profile(entity, day, expected, subscribable=True):
        page = Page(f"{base}/entity/{entity}?as_of={day}", True)
        expected_subscriptions = [f"/api/v1/watch?organization={entity}"] if subscribable else []
        assert page.controls.get("subscribe-filing-scope", []) == expected_subscriptions
        citations = [link for link in page.controls.get("inspect-value-source", [])
                     if urlsplit(link).path == filing_path and urlsplit(link).fragment.startswith("beneficiary-entry-")]
        assert [urlsplit(link).fragment for link in citations] == [
            f"beneficiary-entry-{index}" for index in expected
        ], (entity, day, citations)
        assert [index for index, text in enumerate(statements, 1) if text in page.text] == sorted(expected)
        assert ("BeneficiaryStatements" in page.components) == bool(expected)
        if expected:
            age = "Future-dated source" if day == "2023-01-01" else "10 days old"
            assert age in page.text and "Fictional register bulletin" in page.text
        return citations

    build(db)
    owners = [(subject, sorted(range(1, 13), key=str)), (counterpart, sorted(range(1, 12), key=str))]
    feed = "?organization=" + subject
    assert request(base, feed)[0] == 200
    for entity, expected in owners:
        assert [int(entry["ordinal"]) for entry in compiled_beneficiaries(db, entity)] == expected
        for day in ("2023-01-01", "2025-05-17"):
            links = profile(entity, day, expected)
            filing = Page(base + links[-1], True)
            assert all(f"beneficiary-entry-{index}" in filing.anchors for index in expected)
            assert all(f"beneficiary_statements[{index - 1}]" in filing.parts for index in expected)

    # A no-op write invalidates the snapshot while retaining the same filing edition.
    psql("INSERT INTO core.entity_source SELECT * FROM core.entity_source WHERE false", db)
    assert request(base, feed)[0] == 503
    for entity, expected in owners:
        for day in ("2023-01-01", "2025-05-17"):
            profile(entity, day, expected)
    build(db)

    psql(decision("source", source), db)
    assert compiled_beneficiaries(db, subject)
    for entity, _ in owners:
        profile(entity, "2025-05-17", [])
    build(db)
    assert all(compiled_beneficiaries(db, entity) == [] for entity, _ in owners)

    psql(decision("source", source, "release"), db)
    for entity, expected in owners:
        profile(entity, "2025-05-17", expected)
    build(db)
    assert len(compiled_beneficiaries(db, subject)) == 12

    # Change only the disposable fixture's export policy. The reader still has display rights.
    with writer(db) as connection:
        connection.execute("""
            UPDATE core.source_terms SET policy=jsonb_set(policy,'{allow_export}','false')
            WHERE terms_key='synthetic'
        """)
        connection.execute("SET LOCAL ROLE em_demo_reader")
        assert connection.execute("SELECT export_allowed FROM api.source WHERE id=%s", (source,)).fetchone() == (False,)
    for entity, expected in owners:
        profile(entity, "2025-05-17", expected, subscribable=False)
    build(db)
    for entity, expected in owners:
        assert compiled_beneficiaries(db, entity) is None
        profile(entity, "2025-05-17", expected, subscribable=False)
    assert request(base, feed)[0] == 404

    psql("""UPDATE core.source_terms SET policy=jsonb_set(policy,'{allow_export}','true')
            WHERE terms_key='synthetic'""", db)
    build(db)
    profile(subject, "2025-05-17", owners[0][1])
    assert request(base, feed)[0] == 200
    psql(decision("entity", subject), db)
    assert compiled_beneficiaries(db, subject)
    try:
        profile(subject, "2025-05-17", owners[0][1])
    except HTTPError as error:
        assert error.code == 404
    else:
        raise AssertionError("The stale overview exposed a withdrawn organization")
    assert request(base, feed)[0] == 503
    psql(decision("entity", subject, "release"), db)
    profile(subject, "2025-05-17", owners[0][1])
    print("Compiled and live profiles preserved beneficiary evidence and subscription rights.", flush=True)
