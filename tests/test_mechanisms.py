import json
import unittest
from datetime import date, timedelta
from unittest.mock import patch
from uuid import uuid4
from scripts.build_watch import watch_pattern_rows
from scripts.db import ROOT, load_demo, migrate, psql, start, writer
from scripts.contest_index import mechanism_rows
from scripts.mixed_pattern_candidate_probe import candidate_methods, candidate_summary, evidence_keys
from scripts.mixed_pattern_count_probe import count_methods
from tests.test_data import uid
from tests.test_suppression import decision
from tests.test_accounting_properties import BOOKED, Line, write_filing


class Mechanisms(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        start()
        cls.db = 'em_test_' + uuid4().hex
        psql('CREATE DATABASE ' + cls.db, 'postgres')
        cls.addClassCleanup(psql, 'DROP DATABASE ' + cls.db, 'postgres')
        migrate(cls.db)
        load_demo(cls.db)

    def labels(self, c, id, start=None, end=None):
        c.execute('SET LOCAL ROLE em_demo_reader')
        results=c.execute("""SELECT method,unit,observed,evidence,scope_count FROM api.organization_mechanisms(
            %s::uuid[],NULL,%s,%s,NULL,NULL,30,80,3,1)""",([uid(id)],start,end)).fetchall()
        c.execute('RESET ROLE')
        return {(m,u):(v,ev,n) for m,u,v,ev,n in results}

    def test_count_only_control_matches_registered_methods_after_withdrawal(self):
        catalog = json.loads((ROOT / "apps/web/ui/metric-registry.json").read_text())
        with writer(self.db) as connection:
            for withdrawn in (False, True):
                if withdrawn:
                    connection.execute(decision("source", uid(18200)))
                connection.execute("SET LOCAL ROLE em_demo_reader")
                expected = {row[1]: row[5] for row in mechanism_rows(connection, None, catalog).fetchall()}
                self.assertEqual(count_methods(connection, catalog), expected)
                connection.execute("RESET ROLE")
            connection.rollback()

    def test_candidate_counts_and_citations_match_registered_methods(self):
        catalog = json.loads((ROOT / "apps/web/ui/metric-registry.json").read_text())
        with writer(self.db) as connection:
            definition, = connection.execute("""
                SELECT pg_get_functiondef('core.mixed_pattern_summary(uuid[],text,text,integer,numeric,integer,integer,numeric,numeric,integer,boolean,boolean)'::regprocedure)
            """).fetchone()
            self.assertIn("FROM core.pattern_registration_attribute", definition)
            formation, = connection.execute("""
                SELECT id FROM api.entity_attribute
                WHERE dataset='synthetic' AND attribute='registration_detail'
                  AND series='formation' AND is_current AND classification='documented'
                ORDER BY id LIMIT 1
            """).fetchone()
            states = [(None, None, None), ("source", uid(18200), "suppress"),
                      ("source", uid(18200), "release"), ("attribute", str(formation), "suppress"),
                      ("attribute", str(formation), "release")]
            for kind, target, action in states:
                if action:
                    connection.execute(decision(kind, target, action))
                connection.execute("SET LOCAL ROLE em_demo_reader")
                expected = mechanism_rows(connection, None, catalog).fetchall()
                targets = sorted({row[0] for row in expected})
                counts, ledger = candidate_methods(connection, catalog, targets)
                self.assertEqual(counts, {row[1]: row[5] for row in expected})
                actual = {(row["entity_id"], row["method"], row["unit"], row["observed"]):
                          set(evidence_keys(row["evidence"])) for row in ledger}
                canonical = {(str(row[0]), row[1], row[2], row[3]): set(evidence_keys(row[4])) for row in expected}
                self.assertEqual(actual, canonical)
                compiled = {(entity, method, unit, value): (set(evidence_keys(evidence)), int(count))
                            for entity, method, unit, value, evidence, count in watch_pattern_rows(connection, catalog)}
                self.assertEqual(compiled, {key: (citations, counts[key[1]]) for key, citations in canonical.items()})
                self.assertEqual(connection.execute("SELECT current_user").fetchone(), ("em_demo_reader",))
                for method in catalog.keys() & {
                    "recent_formation", "post_election_disclosure", "single_source_committee",
                    "multi_step_chain", "pass_through_spending",
                }:
                    page = candidate_summary(connection, catalog, targets, method)
                    self.assertEqual(page["counts"], {method: str(counts[method])} if method in counts else {})
                    self.assertEqual(page["page"],
                                     sorted({str(row[0]) for row in expected if row[1] == method})[:26])
                    self.assertEqual(page["ledger"], [row for row in ledger if row["method"] == method])
                formation_page = candidate_summary(connection, catalog, [], "recent_formation")
                self.assertEqual(formation_page["ledger"], [row for row in ledger
                                 if row["method"] == "recent_formation" and row["entity_id"] in formation_page["page"][:25]])
                if formation_page["page"]:
                    after = candidate_summary(connection, catalog, [], "recent_formation", formation_page["page"][-1])
                    self.assertEqual((after["page"], after["ledger"], after["counts"]), ([], [], formation_page["counts"]))
                population = sorted({str(row[0]) for row in expected if row[1] == "single_source_committee"})
                self.assertEqual(candidate_summary(connection, catalog, [], "single_source_committee")["page"],
                                 population[:26])
                if population:
                    self.assertEqual(candidate_summary(
                        connection, catalog, [], "single_source_committee", population[0])["page"], population[1:27])
                source_page = candidate_summary(
                    connection, catalog, targets, "single_source_committee", evidence_only=True)
                self.assertEqual(source_page["counts"], {})
                self.assertEqual(source_page["page"], [])
                self.assertEqual(source_page["ledger"], [row for row in ledger
                                                         if row["method"] == "single_source_committee"])
                connection.execute("RESET ROLE")
            for role in ("em_reader", "em_demo_reader"):
                self.assertEqual(connection.execute("""
                    SELECT has_table_privilege(%s,'core.pattern_registration_attribute','SELECT')
                """, (role,)).fetchone(), (False,))
            connection.execute("SET LOCAL ROLE em_reader")
            self.assertIsNone(candidate_summary(connection, catalog, [], "single_source_committee"))
            connection.execute("RESET ROLE")
            connection.execute("SET LOCAL SESSION AUTHORIZATION em_demo_reader")
            self.assertEqual(list(watch_pattern_rows(connection, catalog)), mechanism_rows(connection, None, catalog).fetchall())
            connection.rollback()

    def test_formation_threshold_and_first_donor_day(self):
        # Keep the first spending and donor filings fixed. Amend the two calendar
        # facts so both sides of each inclusive or exclusive boundary are read.
        with writer(self.db) as c:
            for index,(age,after) in enumerate([(31,-1),(30,0),(29,1),(0,2),(-1,3)]):
                source = uid(20000 + 10*(700+index)+1)
                write_filing(c,700+index,1,Line(2,3,'GBP',100,'accepted'))
                formation=date(2025,4,29)-timedelta(days=age)
                election=date(2025,5,10)-timedelta(days=after)
                for series,day in [('formation',formation),('scheduled_election',election)]:
                    c.execute("""SELECT core.record_entity_attribute('synthetic',%s,'registration_detail',
                       %s,%s,%s,%s,%s,'documented','accept')""",(uid(18001),series,day.isoformat(),source,series,203400+index))
                rows=self.labels(c,18001)
                self.assertEqual(('recent_formation','days') in rows,0<=age<=30)
                self.assertEqual(('post_election_disclosure','days') in rows,after>0)
                self.assertTrue(all(v[1] and v[2]>0 for v in rows.values()))
            c.rollback()

    def test_watch_expenditure_inputs_follow_filing_rights(self):
        with writer(self.db) as connection:
            for withdrawn in (False, True):
                if withdrawn:
                    connection.execute(decision('source', uid(18200)))
                connection.execute('SET LOCAL ROLE em_demo_reader')
                filed = connection.execute('SELECT source_id FROM api.watch_expenditure_source').fetchall()
                eligible = connection.execute("""SELECT DISTINCT d.source_id FROM api.transfer_diagram_entry d
                    JOIN api.source s ON s.id=d.source_id WHERE s.export_allowed
                    AND d.indicator IN ('support','oppose')""").fetchall()
                self.assertEqual(set(filed), set(eligible))
                self.assertEqual({str(row[0]) for row in filed}, set() if withdrawn else {uid(18200)})
                connection.execute('RESET ROLE')
            connection.execute('SET LOCAL ROLE em_reader')
            self.assertEqual(connection.execute('SELECT * FROM api.watch_expenditure_source').fetchall(), [])
            connection.rollback()

    def test_public_pattern_eligibility_preserves_noncommittee_expenditures(self):
        with writer(self.db) as connection:
            connection.execute("SET LOCAL ROLE em_demo_reader")
            committees = connection.execute("SELECT id FROM api.organization_class WHERE org_class='committee'").fetchall()
            self.assertTrue(committees)
            connection.execute("RESET ROLE")
            for (committee,) in committees:
                connection.execute(decision("entity", committee))
            for withdrawn in (False, True):
                if withdrawn:
                    connection.execute(decision("source", uid(18200)))
                connection.execute("SET LOCAL ROLE em_demo_reader")
                self.assertEqual(connection.execute(
                    "SELECT id FROM api.organization_class WHERE org_class='committee'"
                ).fetchall(), [])
                self.assertEqual(connection.execute(
                    "SELECT api.public_mechanisms_possible()"
                ).fetchone(), (not withdrawn,))
                connection.execute("RESET ROLE")
            connection.rollback()

    def test_race_eligibility_reads_coded_evidence_for_an_ordinary_spender(self):
        with writer(self.db) as connection:
            assertion = write_filing(connection, 759, 1, Line(1, 2, 'USD', 100, 'accepted'),
                                     filed_fields={'indicator': 'support'})
            for action, expected in ((None, True), ('suppress', False), ('release', True)):
                if action:
                    connection.execute(decision('assertion', assertion, action))
                connection.execute('SET LOCAL ROLE em_demo_reader')
                self.assertEqual(connection.execute('SELECT org_class FROM api.organization_class WHERE id=%s',
                                                    (uid(1),)).fetchone(), ('organization',))
                self.assertEqual(connection.execute('SELECT api.contest_mechanisms_possible(%s::uuid[])',
                                                    ([uid(1)],)).fetchone(), (expected,))
                connection.execute('RESET ROLE')
            connection.rollback()

    def test_single_source_certification_requires_admitted_positive_receipts(self):
        db = 'em_test_' + uuid4().hex
        psql('CREATE DATABASE ' + db, 'postgres')
        self.addCleanup(psql, 'DROP DATABASE ' + db, 'postgres')
        migrate(db)
        with writer(db) as connection:
            for n, kind in [(1, "organization"), (2, "committee"), (3, "committee"), (4, "organization")]:
                name = f"Fictional certification register {n}"
                source = uid(85000+n)
                connection.execute("""INSERT INTO core.entity(dataset,id,name,kind,publishable)
                    VALUES ('synthetic',%s,%s,'organization',true)""", (uid(n),name))
                connection.execute("""INSERT INTO core.source_record(dataset,id,publisher,source_key,version,
                    original_url,retrieved_at,published_on,terms_key,record_cleared,source_kind,original,extraction,transformation)
                    VALUES ('synthetic',%s,'Fictional certification register',%s,1,'https://example.invalid/register',
                    '2034-06-15','2034-06-15','synthetic',true,'primary',
                    jsonb_build_object('name',%s::text,'type','organization','organization_class',%s::text),
                    'Authored register','Exact cited fields')""", (source,str(n),name,kind))
                connection.execute("INSERT INTO core.entity_source VALUES ('synthetic',%s,%s)", (uid(n),source))
                for attribute, series, value, locator in (
                    ("name", "", name, "name"),
                    ("type", "", "organization", "type"),
                    ("registration_detail", "organization_class", kind, "organization_class"),
                ):
                    connection.execute("""SELECT core.record_entity_attribute('synthetic',%s,%s,%s,%s,%s,%s,203406,
                        'documented','accept')""", (uid(n),attribute,series,value,source,locator))

            def population():
                connection.execute("SET LOCAL ROLE em_demo_reader")
                (ids,) = connection.execute("SELECT api.public_single_source_population(80)").fetchone()
                connection.execute("RESET ROLE")
                return None if ids is None else [str(id) for id in ids]

            catalog = json.loads((ROOT / "apps/web/ui/metric-registry.json").read_text())

            def candidate_count():
                connection.execute("SET LOCAL ROLE em_demo_reader")
                counts, _ = candidate_methods(connection, catalog, [])
                connection.execute("RESET ROLE")
                return counts.get("single_source_committee", 0)

            earliest = write_filing(connection, 741, 1, Line(1, 2, "USD", 100, "accepted"))
            later = write_filing(connection, 742, 1, Line(1, 2, "USD", 100, "accepted"))
            euro = write_filing(connection, 743, 1, Line(1, 2, "EUR", 100, "accepted"))
            write_filing(connection, 744, 1, Line(1, 3, "USD", 100, "accepted"))
            self.assertEqual(population(), [uid(2), uid(3)])
            connection.execute(decision("assertion", earliest))
            self.assertEqual(population(), [uid(2), uid(3)])
            self.assertEqual(candidate_count(), 2)

            connection.execute("SET LOCAL ROLE em_demo_reader")
            rows = connection.execute("""SELECT unit,evidence FROM api.public_single_source_evidence(%s::uuid[])
                ORDER BY unit""", ([uid(2)],)).fetchall()
            self.assertEqual([(unit,[entry["assertion_id"] for entry in evidence]) for unit,evidence in rows],
                             [("EUR",[euro]),("USD",[later])])
            connection.execute("SET LOCAL ROLE em_reader")
            self.assertEqual(connection.execute("SELECT api.public_single_source_population(80)").fetchone(), (None,))
            self.assertEqual(connection.execute("SELECT * FROM api.public_single_source_evidence(%s::uuid[])",
                                                ([uid(2)],)).fetchall(), [])
            connection.execute("RESET ROLE")
            connection.execute(decision("assertion", later) + decision("assertion", euro))
            self.assertEqual(population(), [uid(3)])
            self.assertEqual(candidate_count(), 1)
            write_filing(connection, 745, 1, Line(4, 2, "USD", -100, "accepted"))
            self.assertIsNone(population())
            self.assertEqual(candidate_count(), 1)
            connection.rollback()

    def test_exact_funding_threshold_currency_and_missing_amount(self):
        with writer(self.db) as c:
            for key,payer,currency,cents in [(710,1,'GBP',8000),(711,2,'GBP',2000),
                    (712,1,'EUR',7999),(713,2,'EUR',2001),(714,1,'CAD',1),(715,2,'CAD',None)]:
                write_filing(c,key,1,Line(payer,18001,currency,cents,'accepted'))
            rows=self.labels(c,18001,BOOKED,BOOKED)
            self.assertEqual(rows[('single_source_committee','GBP')][0],'80.0000')
            self.assertNotIn(('single_source_committee','EUR'),rows)
            self.assertNotIn(('single_source_committee','CAD'),rows)
            c.execute(decision('source',uid(20000+7100+1)))
            self.assertEqual(self.labels(c,18001,BOOKED,BOOKED)[('single_source_committee','GBP')][0],'100.0000')
            c.rollback()

    def test_three_distinct_steps_to_an_expenditure(self):
        with writer(self.db) as c, patch('tests.test_accounting_properties.BOOKED','2025-04-28'):
            # A cycle through the spender creates three dated edges, but
            # only two distinct organizations precede the expenditure.
            write_filing(c,719,1,Line(18002,18001,'EUR',100,'accepted'))
            write_filing(c,721,1,Line(18001,18002,'EUR',100,'accepted'))
            self.assertNotIn(('multi_step_chain','EUR'),self.labels(c,18002))
            write_filing(c,720,1,Line(2,18001,'EUR',100,'accepted'))
            rows=self.labels(c,18002)
            self.assertEqual(len(rows[('multi_step_chain','EUR')][1]),3)
            c.execute(decision('source',uid(20000+7200+1)))
            self.assertNotIn(('multi_step_chain','EUR'),self.labels(c,18002))
            c.rollback()

    def test_pass_through_thresholds_receipt_windows_and_withdrawal(self):
        with writer(self.db) as c:
            def filed(key, revision, day, payer, payee, cents, fields=None, currency='GBP'):
                with patch('tests.test_accounting_properties.BOOKED', str(day)):
                    write_filing(c, key, revision, Line(payer, payee, currency, cents, 'accepted'), filed_fields=fields)

            def result(reader='em_demo_reader', last='2034-09-01'):
                c.execute('SET LOCAL ROLE ' + reader)
                rows = c.execute("""SELECT entity_id,unit,observed,evidence,scope_count
                    FROM api.organization_mechanisms(NULL,NULL,'2034-06-01',%s,NULL,NULL,30,80,3,1,80,50,60)
                    WHERE method='pass_through_spending'""", (last,)).fetchall()
                c.execute('RESET ROLE')
                return rows

            ie = {'expenditure_type': 'IE'}
            first = date(2034, 6, 1)
            last = (first + timedelta(days=60)).isoformat()
            outside = (first + timedelta(days=61)).isoformat()
            filed(731, 1, first, 1, 18001, 4000)
            filed(732, 1, first, 1, 18001, 4000)
            filed(733, 1, last, 2, 18001, 2000)
            filed(734, 1, last, 18001, 3, 4999, ie)
            filed(735, 1, outside, 18001, 3, 50000, ie)
            filed(736, 1, last, 18001, 3, 10000, {'indicator': 'support', 'expenditure_type': 'OTHER'})
            filed(737, 1, last, 18001, 3, 50000, ie, 'EUR')
            self.assertEqual(result(), [])
            filed(734, 2, last, 18001, 3, 5000, ie)
            rows = result()
            self.assertEqual([(str(org), unit, value, n) for org, unit, value, _, n in rows],
                             [(uid(18001), 'GBP', '50.0000', 1)])
            citations = [p for group in rows[0][3] for p in group]
            self.assertEqual({p['assertion_id'] for p in citations},
                             {uid(10000+key*10+rev) for key, rev in [(731,1),(732,1),(733,1),(734,2)]})
            self.assertEqual(len(citations), 4)
            self.assertEqual(result(), rows)
            self.assertEqual(result('em_reader'), [])
            self.assertEqual(result(last=(first+timedelta(days=59)).isoformat()), [])
            # Keep the spending share over 50% while moving only the receipt share below 80%.
            filed(734, 3, last, 18001, 3, 5100, ie)
            filed(733, 2, last, 2, 18001, 2001)
            self.assertEqual(result(), [])
            filed(733, 3, last, 2, 18001, 1999)
            filed(734, 4, first, 18001, 3, 5001, ie)
            self.assertTrue(result())
            filed(738, 1, last, 18001, 3, None, ie)
            self.assertEqual(result(), [])
            c.execute(decision('source',uid(20000+738*10+1)))
            self.assertTrue(result())
            c.execute(decision('source',uid(20000+734*10+4)))
            self.assertEqual(result(), [])
            c.rollback()

    def test_pattern_population_counts_organizations_before_target_filter(self):
        with writer(self.db) as c:
            # Two non-committee intermediaries qualify. One qualifies in two currencies.
            for key, payer, payee, unit, spent in [
                    (751, 1, 2, 'GBP', False), (752, 2, 4, 'GBP', True),
                    (753, 1, 2, 'CAD', False), (754, 2, 4, 'CAD', True),
                    (755, 1, 3, 'GBP', False), (756, 3, 4, 'GBP', True)]:
                write_filing(c, key, 1, Line(payer, payee, unit, 100, 'accepted'),
                             filed_fields={'expenditure_type': 'IE'} if spent else None)
            def scoped(category):
                c.execute('SET LOCAL ROLE em_demo_reader')
                rows = c.execute("""SELECT unit,observed,scope_count FROM api.organization_mechanisms(
                    %s::uuid[],%s,%s,%s,NULL,NULL,30,80,3,1,80,50,60)
                    WHERE method='pass_through_spending' ORDER BY unit""",
                                 ([uid(2)], category, BOOKED, BOOKED)).fetchall()
                c.execute('RESET ROLE')
                return rows
            self.assertEqual(scoped('funds'), [('CAD','100.0000',2), ('GBP','100.0000',2)])
            self.assertEqual(scoped('contract'), [])

            def ranked_chains():
                c.execute('SET LOCAL ROLE em_demo_reader')
                live = c.execute("""SELECT * FROM api.public_entry_live_chain()
                    ORDER BY currency,chain_rank""").fetchall()
                self.assertEqual(live, c.execute("""SELECT * FROM api.public_entry_chain
                    ORDER BY currency,position""").fetchall())
                c.execute('RESET ROLE')
                return live

            before = ranked_chains()
            self.assertTrue({'CAD', 'GBP'} <= {currency for _, _, currency, _ in before})
            c.execute(decision('source',uid(20000+756*10+1)))
            self.assertEqual(scoped('funds'), [('CAD','100.0000',1), ('GBP','100.0000',1)])
            self.assertNotEqual(ranked_chains(), before)
            challenged = uid(10000+752*10+1)
            self.assertIn(challenged, {str(row[1]) for row in ranked_chains()})
            c.execute("INSERT INTO core.citation VALUES ('synthetic',%s,%s,'challenges','Fictional dispute')",
                      (challenged, uid(103)))
            self.assertNotIn(challenged, {str(row[1]) for row in ranked_chains()})
            c.rollback()
