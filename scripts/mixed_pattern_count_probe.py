"""Measure the unfiltered count-only prototype on the owned mixed fixture."""
import json
from time import monotonic

from psycopg.errors import QueryCanceled

from scripts.db import ROOT, psql, writer
from scripts.volume import FIXTURES, owned_database, verify_volume_counts
from tests.test_suppression import decision

METRICS = {
    "formation_days": ("recent_formation", "maximumDays"),
    "donor_share": ("single_source_committee", "minimumPercent"),
    "chain_steps": ("multi_step_chain", "minimumSteps"),
    "days_after": ("post_election_disclosure", "minimumDaysAfter"),
    "receipt_share": ("pass_through_spending", "minimumReceiptPercent"),
    "spending_share": ("pass_through_spending", "minimumSpendingPercent"),
    "receipt_days": ("pass_through_spending", "maximumDays"),
}
COUNT_ONLY = FIXTURES / "mixed_pattern_counts.sql"
DIRECTORY = """
SELECT e.*,jsonb_build_object('source_id',e.type_source_id,
    'attribute_id',e.type_attribute_id,'classification',e.type_classification)
FROM api.entity e WHERE e.id=ANY(ARRAY(
    SELECT entity_id FROM api.entity_attribute WHERE source_id=%(source)s
    UNION ALL SELECT entity_id FROM api.objective_source_entry WHERE source_id=%(source)s
    UNION ALL SELECT entity_id FROM api.recorded_outcome WHERE source_id=%(source)s
    UNION ALL SELECT unnest(ARRAY[beneficiary_id,from_id]) FROM api.beneficiary_statement WHERE source_id=%(source)s
))
ORDER BY e.name,e.id
"""


def timed(db, label, read, *, deadline=5, scoped=True):
    with writer(db) as connection:
        connection.execute("SET LOCAL ROLE em_demo_reader")
        connection.execute("SELECT set_config('statement_timeout',%s,true)", (f"{deadline}s",))
        if scoped:
            connection.execute("SET LOCAL jit=off; SET LOCAL enable_nestloop=off; "
                               "SET LOCAL join_collapse_limit=1; SET LOCAL from_collapse_limit=1")
        started = monotonic()
        try:
            with connection.transaction():
                result = read(connection)
        except QueryCanceled as error:
            print(label, round(monotonic()-started,3), error.sqlstate, flush=True)
            return None
        print(label, round(monotonic()-started,3), result, flush=True)
        return result


def count_methods(connection, catalog):
    arguments = {name:catalog[method]["1"]["parameters"][key] for name,(method,key) in METRICS.items()}
    return dict(connection.execute(COUNT_ONLY.read_text(), arguments).fetchall())


def measure_counts(db, expected):
    catalog = json.loads((ROOT / "apps/web/ui/metric-registry.json").read_text())
    result = timed(db, "count-only, reader deadline", lambda c: count_methods(c, catalog))
    if result is None:
        result = timed(db, "count-only, diagnostic deadline", lambda c: count_methods(c, catalog), deadline=90)
    if result is not None:
        assert result == expected, result
    return result


def main():
    db = owned_database()
    verify_volume_counts(db, "homepage-mixed")
    with writer(db) as connection:
        claim, source = connection.execute("""
            SELECT a.id::text,a.source_id::text FROM core.transfer t JOIN core.assertion a
                ON (a.dataset,a.id)=(t.dataset,t.assertion_id)
            WHERE t.dataset='synthetic' AND t.namespace='volume-fixture' AND t.transaction_key='999999'
        """).fetchone()
    for relation in ("api.documented_transfer_scope", "api.transfer_diagram_entry"):
        timed(db, relation, lambda c: c.execute("SELECT count(*) FROM " + relation).fetchone()[0])
    timed(db, "transfer admission by assertion", lambda c: c.execute(
        "SELECT count(*) FROM api.documented_transfer_scope WHERE assertion_id=%s", (claim,)).fetchone()[0])
    timed(db, "diagram by filing source", lambda c: c.execute(
        "SELECT count(*) FROM api.transfer_diagram_entry WHERE source_id=%s AND independent_expenditure",
        (source,)).fetchone()[0])
    coded = timed(db, "diagram by assertion", lambda c: c.execute(
        "SELECT indicator,independent_expenditure FROM api.transfer_diagram_entry WHERE assertion_id=%s",
        (claim,)).fetchall())
    assert coded is None or coded == [("support",True)]
    counts = {"single_source_committee":10001,"recent_formation":1,"post_election_disclosure":1,
              "multi_step_chain":1,"pass_through_spending":1}
    measure_counts(db, counts)
    psql(decision("assertion",claim), db)
    try:
        timed(db, "filing directory immediately after withdrawal",
              lambda c: len(c.execute(DIRECTORY, {"source":source}).fetchall()), scoped=False)
        measure_counts(db, {method:n for method,n in counts.items()
                            if method not in ("multi_step_chain","pass_through_spending")})
    finally:
        psql(decision("assertion",claim,"release"), db)
    timed(db, "filing directory immediately after release",
          lambda c: len(c.execute(DIRECTORY, {"source":source}).fetchall()), scoped=False)


if __name__ == "__main__":
    main()
