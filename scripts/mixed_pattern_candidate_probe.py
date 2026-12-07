"""Check candidate-first patterns on the disposable mixed fixture."""
import json

from scripts.db import ROOT, psql, writer
from scripts.mixed_pattern_count_probe import METRICS, timed
from scripts.volume import FIXTURES, owned_database, verify_volume_counts
from tests.test_suppression import decision

CANDIDATES = FIXTURES / "mixed_pattern_candidates.sql"


def candidate_methods(connection, catalog, targets):
    arguments = {name: catalog[method]["1"]["parameters"][key] for name, (method, key) in METRICS.items()}
    counts, evidence = connection.execute(CANDIDATES.read_text(), {**arguments, "targets": targets}).fetchone()
    return counts or {}, evidence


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


def main():
    db = owned_database()
    verify_volume_counts(db, "homepage-mixed")
    catalog = json.loads((ROOT / "apps/web/ui/metric-registry.json").read_text())
    full_counts = {"single_source_committee": 10001, "recent_formation": 1, "post_election_disclosure": 1,
                   "multi_step_chain": 1, "pass_through_spending": 1}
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
            connection.execute("SET LOCAL ROLE em_funding_lookup")
            return candidate_methods(connection, catalog, targets)

        result = timed(db, f"{state}: candidate counts and evidence", read)
        if result is None:
            result = timed(db, f"{state}: bounded diagnostic", read, deadline=90)
        assert result is not None, state
        counts, ledger = result
        expected_counts = full_counts if visible else {k: v for k, v in full_counts.items()
                                                        if k not in ("multi_step_chain", "pass_through_spending")}
        assert counts == expected_counts, counts
        expected_rows = {
            (str(targets[0]), "recent_formation"): [calendar["formation"], claims["999998"]],
            (str(targets[0]), "post_election_disclosure"): [calendar["scheduled_election"], claims["999997"]],
            (str(targets[0]), "single_source_committee"): [claims["999997"]],
            (str(targets[1]), "single_source_committee"): [claims["999996"], claims["999998"]],
        }
        if visible:
            expected_rows.update({
                (str(targets[1]), "multi_step_chain"): [claims[key] for key in ("999997", "999998", "999999")],
                (str(targets[1]), "pass_through_spending"): [claims[key] for key in ("999996", "999998", "999999")],
            })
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
    main()
