"""Check candidate-first patterns on the disposable mixed fixture."""
import argparse
from concurrent.futures import ThreadPoolExecutor
import json
from threading import Barrier

from scripts.db import ROOT, psql, writer
from scripts.mixed_pattern_count_probe import METRICS, timed
from scripts.volume import owned_database, verify_volume_counts
from tests.test_suppression import decision

MIXED_COUNTS = {"single_source_committee": 10001, "recent_formation": 1, "post_election_disclosure": 1,
                "multi_step_chain": 1, "pass_through_spending": 1}


def candidate_summary(connection, catalog, targets, method=None, after=None, *, evidence_only=False):
    arguments = [catalog[method_id]["1"]["parameters"][key] for method_id, key in METRICS.values()]
    (summary,) = connection.execute("""
        SELECT api.public_mixed_pattern_summary(%s::uuid[],%s,%s,%s,%s,%s,%s,%s,%s,%s,%s)
    """, (targets, method, after, *arguments, evidence_only)).fetchone()
    return summary


def candidate_methods(connection, catalog, targets):
    summary = candidate_summary(connection, catalog, targets)
    return {key: int(value) for key, value in summary["counts"].items()}, summary["ledger"]


def evidence_keys(evidence):
    for item in evidence:
        if isinstance(item, list):
            yield from evidence_keys(item)
        else:
            yield (item["source_id"], item.get("assertion_id"), item.get("attribute_id"), item.get("source_anchor"))


def verify_citations(connection, evidence, expected):
    assert set(evidence) == set(expected)
    for source, claim, attribute, anchor in sorted(evidence):
        assert not anchor
        if claim:
            query = """SELECT DISTINCT locator FROM api.filing_evidence
                       WHERE source_id=%s AND assertion_id=%s AND stance='basis'"""
        else:
            query = "SELECT locator FROM api.entity_attribute WHERE source_id=%s AND id=%s"
        rows = connection.execute(query, (source, claim or attribute)).fetchall()
        assert rows == [(expected[source, claim, attribute, anchor],)], rows
    return len(evidence)


def check_headroom(db, catalog):
    with writer(db) as connection:
        page = [row[0] for row in connection.execute("""
            SELECT entity_id FROM core.entity_attribute
            WHERE dataset='synthetic' AND attribute='registration_detail'
              AND series='organization_class' AND value='committee'
            ORDER BY entity_id LIMIT 25
        """)]
        expected = {str(entity): set() for entity in page}
        for entity, source, claim in connection.execute("""
            SELECT a.object::text,a.source_id::text,a.id::text FROM core.assertion a
            JOIN core.transfer t ON (t.dataset,t.assertion_id)=(a.dataset,a.id)
            WHERE a.dataset='synthetic' AND a.object=ANY(%s::uuid[])
        """, (page,)):
            expected[entity].add((source, claim, None, None))
    assert len(page) == 25 and sum(map(len, expected.values())) == 2500

    def check(label, *, ledger, start=None):
        def read(connection):
            if start:
                start.wait(timeout=15)
            counts, rows = candidate_methods(connection, catalog, page if ledger else [])
            assert counts == MIXED_COUNTS
            if not ledger:
                assert rows == []
                return counts
            assert [row["entity_id"] for row in rows] == [str(entity) for entity in page]
            assert all((row["method"], row["unit"], row["observed"]) ==
                       ("single_source_committee", "USD", "100.0000") for row in rows)
            assert {row["entity_id"]: set(evidence_keys(row["evidence"])) for row in rows} == expected
            return {"rows": len(rows), "citations": 2500}
        return timed(db, label, read) is not None

    outcomes = []
    for trial in range(1, 4):
        outcomes.append(check(f"isolated count {trial}", ledger=False))
        outcomes.append(check(f"isolated ledger {trial}", ledger=True))
    for trial in range(1, 3):
        start = Barrier(2)
        with ThreadPoolExecutor(max_workers=2) as pool:
            count = pool.submit(check, f"overlap count {trial}", ledger=False, start=start)
            ledger = pool.submit(check, f"overlap ledger {trial}", ledger=True, start=start)
            outcomes.extend((count.result(), ledger.result()))
    assert all(outcomes), f"{outcomes.count(False)} of {len(outcomes)} reads reached the deadline"


def main(*, headroom=False):
    db = owned_database()
    verify_volume_counts(db, "homepage-mixed")
    catalog = json.loads((ROOT / "apps/web/ui/metric-registry.json").read_text())
    if headroom:
        check_headroom(db, catalog)
        return
    with writer(db) as connection:
        targets = [row[0] for row in connection.execute("""
            SELECT md5('volume-organization-'||n)::uuid FROM (VALUES (20001),(20002)) p(n)
        """)]
        claims = {key: (source, claim, None, None, locator) for key, source, claim, locator in connection.execute("""
            SELECT t.transaction_key,a.source_id::text,a.id::text,a.locator
            FROM core.transfer t JOIN core.assertion a ON (a.dataset,a.id)=(t.dataset,t.assertion_id)
            WHERE t.dataset='synthetic' AND t.namespace='volume-fixture'
              AND t.transaction_key IN ('999996','999997','999998','999999')
        """)}
        calendar = {series: (source, None, attr, None, locator) for series, source, attr, locator in connection.execute("""
            SELECT series,source_id::text,
                core.attribute_reference(entity_id,attribute,series,source_id,locator)::text,locator
            FROM core.entity_attribute
            WHERE dataset='synthetic' AND entity_id=%s AND series IN ('formation','scheduled_election')
        """, (targets[0],))}
    assert len(claims) == 4 and len(calendar) == 2

    def measure(state, visible):
        def read(connection):
            return candidate_methods(connection, catalog, targets)
        result = timed(db, f"{state}: candidate counts and evidence", read)
        if result is None:
            result = timed(db, f"{state}: bounded diagnostic", read, deadline=90)
        assert result is not None, state
        counts, ledger = result
        expected_counts = MIXED_COUNTS if visible else {k: v for k, v in MIXED_COUNTS.items()
                                                        if k not in ("multi_step_chain", "pass_through_spending")}
        assert counts == expected_counts, counts
        expected_rows = {
            (str(targets[0]), "recent_formation"): [calendar["formation"], claims["999998"]],
            (str(targets[0]), "post_election_disclosure"): [calendar["scheduled_election"], claims["999997"]],
            (str(targets[0]), "single_source_committee"): [claims["999997"]],
            (str(targets[1]), "single_source_committee"): [claims["999996"], claims["999998"]],
        }
        expected_observed = {
            (str(targets[0]), "recent_formation"): "14",
            (str(targets[0]), "post_election_disclosure"): "3",
            (str(targets[0]), "single_source_committee"): "100.0000",
            (str(targets[1]), "single_source_committee"): "83.3333",
        }
        if visible:
            expected_rows.update({
                (str(targets[1]), "multi_step_chain"): [claims[key] for key in ("999997", "999998", "999999")],
                (str(targets[1]), "pass_through_spending"): [claims[key] for key in ("999996", "999998", "999999")],
            })
            expected_observed.update({
                (str(targets[1]), "multi_step_chain"): "3",
                (str(targets[1]), "pass_through_spending"): "83.3333",
            })
        assert {(row["entity_id"], row["method"]): row["observed"] for row in ledger} == expected_observed
        actual_rows = {(row["entity_id"], row["method"]): set(evidence_keys(row["evidence"])) for row in ledger}
        assert len(ledger) == len(expected_rows)
        expected_keys = {k: {citation[:4] for citation in v} for k, v in expected_rows.items()}
        assert actual_rows == expected_keys, {k: (actual_rows.get(k), expected_keys.get(k))
                                              for k in actual_rows.keys() | expected_keys.keys()
                                              if actual_rows.get(k) != expected_keys.get(k)}
        expected = {row[:4]: row[4] for group in expected_rows.values() for row in group}
        locators = timed(db, f"{state}: reader locators", lambda c: verify_citations(
            c, set().union(*actual_rows.values()), expected))
        assert locators == len(expected)
        source, claim, _, _, locator = claims["999999"]
        def coded_locator(c):
            c.execute("SET LOCAL jit=off")
            return c.execute("""
                SELECT DISTINCT locator FROM api.filing_evidence
                WHERE source_id=%s AND assertion_id=%s AND stance='basis'
            """, (source, claim)).fetchall()

        rows = timed(db, f"{state}: coded locator", coded_locator, scoped=False)
        if rows is None:
            rows = timed(db, f"{state}: diagnostic coded locator", coded_locator, scoped=False, deadline=30)
        assert rows == ([(locator,)] if visible else [])

    measure("before withdrawal", True)
    claim = claims["999999"][1]
    psql(decision("assertion", claim), db)
    try:
        measure("withdrawn", False)
    finally:
        psql(decision("assertion", claim, "release"), db)
    measure("released", True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--headroom", action="store_true", help="time isolated and overlapping count and ledger reads")
    main(headroom=parser.parse_args().headroom)
