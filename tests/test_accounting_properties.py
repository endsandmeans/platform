"""Compare the published PostgreSQL ledger with an independent decimal oracle."""
from collections import defaultdict
from dataclasses import dataclass
from decimal import Decimal
import json
import unittest
from uuid import uuid4

from hypothesis import example, given, settings, strategies as st
from hypothesis.configuration import set_hypothesis_home_dir

from scripts.db import ROOT, load_demo, migrate, psql, start, writer
from tests.test_data import uid

set_hypothesis_home_dir(ROOT / ".scratch" / "accounting-properties")
BOOKED = "2034-06-12"  # Disjoint from all preloaded fictional transactions.


@dataclass(frozen=True)
class Line:
    payer: int
    payee: int
    currency: str
    cents: int | None
    status: str

    @property
    def amount(self):
        return None if self.cents is None else Decimal(self.cents).scaleb(-2)


entities = st.integers(1, 4)
lines = st.builds(Line, entities, entities, st.sampled_from(["USD", "EUR"]),
                  st.one_of(st.none(), st.integers(-1_000_000, 1_000_000)),
                  st.sampled_from(["accepted", "accepted", "held", "challenged"]))
ledgers = st.lists(st.lists(lines, min_size=1, max_size=3), max_size=6)
boundaries = st.lists(entities, max_size=7)


def write_filing(db, key, revision, line, *, filed_fields=None):
    assertion = uid(10000 + 10 * key + revision)
    source = uid(20000 + 10 * key + revision)
    original = {"payer": uid(line.payer), "payee": uid(line.payee), "currency": line.currency,
                "amount": None if line.amount is None else str(line.amount), "booked": BOOKED}
    if filed_fields is not None:
        original["transfer_lines"] = {str(key): filed_fields}
    db.execute("""
        INSERT INTO core.source_record(dataset,id,publisher,source_key,version,original_url,retrieved_at,
          published_on,terms_key,record_cleared,source_kind,original,extraction,transformation)
        VALUES ('synthetic',%s,'Fictional accounting review',%s,%s,'https://example.invalid/ledger',
          '2034-06-15','2034-06-15','synthetic',true,'primary',%s::jsonb,'Generated filing','Exact line')
        """, (source, str(key), revision, json.dumps(original)))
    db.execute("""
        INSERT INTO core.assertion(dataset,id,claim_key,revision,subject,predicate,object,classification,
          attribution,limitations,effective_from,methodology,source_id,locator)
        VALUES ('synthetic',%s,%s,%s,%s,'funds',%s,'documented','Fictional accounting review',
          'Generated example',%s,'1',%s,'Line 1')
        """, (assertion, uid(30000 + key), revision, original["payer"], original["payee"], BOOKED, source))
    db.execute("""
        INSERT INTO core.transfer(dataset,assertion_id,namespace,transaction_key,version,amount,currency,category,booked_on)
        VALUES ('synthetic',%s,'generated-review',%s,%s,%s,%s,'transfer',%s)
        """, (assertion, str(key), revision, line.amount, line.currency, BOOKED))
    decision = "hold" if line.status == "held" else "accept"
    db.execute("SELECT core.record_review('synthetic',%s,NULL,%s,'synthetic-fixture',1)", (assertion, decision))
    if line.status == "challenged":
        db.execute("INSERT INTO core.citation VALUES ('synthetic',%s,%s,'challenges','Fictional dispute')",
                   (assertion, uid(103)))
    return assertion


def known_sum(values):
    amounts = [value for value in values if value is not None]
    return sum(amounts, Decimal(0)) if amounts else None


def expected_totals(records, members):
    # Classify by crossing the boundary, using the newest filed line of each
    # transaction. Keeping unknowns distinct also tests an all-unknown group.
    groups = defaultdict(list)
    selected = set()
    for assertion, line in records:
        payer, payee = line.payer in members, line.payee in members
        if line.status != "accepted" or not (payer or payee):
            continue
        selected.add(assertion)
        direction = "internal" if payer and payee else "outgoing" if payer else "external"
        groups[line.currency].append((direction, line.amount))
    expected = {}
    for currency, items in groups.items():
        amounts = [value for _, value in items]
        flows = [known_sum(value for label, value in items if label == flow)
                 for flow in ("external", "internal", "outgoing")]
        expected[currency] = (known_sum(amounts), *flows, amounts.count(None), len(items))
    return selected, expected


class AccountingProperties(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        start()
        cls.db = "em_test_" + uuid4().hex
        psql("CREATE DATABASE " + cls.db, "postgres")
        cls.addClassCleanup(psql, "DROP DATABASE " + cls.db, "postgres")
        migrate(cls.db)
        load_demo(cls.db)

    @settings(max_examples=64, derandomize=True, deadline=None, database=None)
    @example(histories=[
        [Line(1, 2, "USD", 9500, "accepted"), Line(1, 2, "USD", 10000, "accepted")],
        [Line(2, 3, "USD", 3000, "accepted")], [Line(3, 3, "USD", -250, "accepted")],
        [Line(2, 4, "USD", 1500, "accepted")], [Line(1, 3, "USD", None, "accepted")],
        [Line(1, 2, "EUR", 1999, "accepted")],
        [Line(1, 2, "USD", 5000, "accepted"), Line(1, 2, "USD", 4900, "held")],
        [Line(1, 2, "USD", 1200, "challenged")]], members=[2, 3, 3])
    @given(histories=ledgers, members=boundaries)
    def test_published_partition_and_latest_revisions(self, histories, members):
        with writer(self.db) as db:
            latest = []
            for key, history in enumerate(histories):
                for revision, line in enumerate(history, 1):
                    assertion = write_filing(db, key, revision, line)
                latest.append((assertion, history[-1]))

            selected, expected = expected_totals(latest, set(members))
            db.execute("SET LOCAL ROLE em_demo_reader")
            for order in (members, sorted(set(members), reverse=True)):
                args = ([uid(member) for member in order], BOOKED, BOOKED)
                basis = db.execute("SELECT assertion_id FROM api.boundary_transfer_basis(%s::uuid[],NULL,%s,%s)", args)
                self.assertCountEqual((str(row[0]) for row in basis), selected)
                totals = db.execute("SELECT * FROM api.boundary_totals(%s::uuid[],NULL,%s,%s)", args)
                actual = {currency: tuple(values) for currency, *values in totals}
                self.assertEqual(actual, expected)
                for gross, external, internal, outgoing, _, _ in actual.values():
                    self.assertEqual(gross, known_sum([external, internal, outgoing]))
            db.rollback()

    @settings(max_examples=32, derandomize=True, deadline=None, database=None)
    @example(first=100, second=100)
    @example(first=-500, second=500)
    @given(first=st.integers(-50000, 50000), second=st.integers(-50000, 50000))
    def test_splitting_a_transfer_preserves_value_and_changes_count(self, first, second):
        def published(amounts):
            with writer(self.db) as db:
                for key, cents in enumerate(amounts):
                    write_filing(db, key, 1, Line(1, 2, "USD", cents, "accepted"))
                db.execute("SET LOCAL ROLE em_demo_reader")
                result = db.execute("""
                    SELECT gross_known,external_known,transaction_count FROM api.boundary_totals(
                        %s::uuid[],NULL,%s,%s)
                    """, ([uid(2)], BOOKED, BOOKED)).fetchone()
                db.rollback()
                return result

        whole = published([first + second])
        parts = published([first, second])
        amount = Decimal(first + second).scaleb(-2)
        self.assertEqual(whole, (amount, amount, 1))
        self.assertEqual(parts, (amount, amount, 2))
