import unittest
from uuid import uuid4
from scripts.db import load_demo, migrate, psql, start, writer
from tests.test_data import uid

class OrganizationComparison(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        start()
        cls.db = 'em_test_'+uuid4().hex
        psql('CREATE DATABASE '+cls.db,'postgres')
        cls.addClassCleanup(psql,'DROP DATABASE '+cls.db,'postgres')
        migrate(cls.db)
        load_demo(cls.db)

    def test_population_scope_source_locators_and_missing_receipts(self):
        with writer(self.db) as c:
            c.execute('SET LOCAL ROLE em_demo_reader')
            def facts(first=None):
                return c.execute("""SELECT fact,unit,value,population,evidence FROM api.organization_comparison(
                    %s,NULL,%s,NULL,NULL,NULL)""",([uid(18001),uid(18002)],first)).fetchall()
            values=facts()
            self.assertTrue(all(row[-1] for row in values))
            amount=next(row for row in values if row[0]=='spending' and row[1]=='USD')
            self.assertEqual(amount[2:4],('1000',1))
            self.assertFalse(any(row[0]=='spending' for row in facts('2026-01-01')))
            shares=c.execute("""SELECT share,currency,terminal FROM api.committee_receipt_trace(
                %s,NULL,NULL,NULL,NULL,NULL)""",([uid(18002)],)).fetchall()
            self.assertIn((100,'USD','committee'), shares)
            self.assertIn((None,'EUR','undisclosed'), shares)
            c.execute('RESET ROLE')
            c.execute('SET LOCAL ROLE em_reader')
            self.assertFalse(c.execute("SELECT * FROM api.organization_comparison(%s,NULL,NULL,NULL,NULL,NULL)",([uid(18001)],)).fetchall())
            self.assertFalse(c.execute("SELECT * FROM api.synthetic_committee_receipt_trace(%s)", (uid(18002),)).fetchall())

    def test_profile_records_preserve_approved_edges_and_signed_totals(self):
        from tests.test_accounting_properties import Line, write_filing
        from tests.test_suppression import decision
        target = uid(18002)
        with writer(self.db) as c:
            claim = write_filing(c, 770, 1, Line(18002, 18002, "CAD", 100, "accepted"))
            write_filing(c, 771, 1, Line(2, 18002, "CAD", None, "accepted"))
            write_filing(c, 772, 1, Line(18002, 3, "EUR", -24, "accepted"))
            for action in (None, "suppress", "release"):
                if action:
                    c.execute(decision("assertion", claim, action))
                c.execute("SET LOCAL ROLE em_demo_reader")
                edges, totals, transfer_fields = c.execute("""
                    SELECT * FROM api.synthetic_organization_profile_records(%s)
                """, (target,)).fetchone()
                expected_edges, = c.execute("""
                    SELECT jsonb_agg(to_jsonb(r)-'dataset'-'filter_end_period' ||
                        jsonb_build_object('documentation',d.documentation) ORDER BY r.id)
                    FROM (SELECT * FROM api.edge_record WHERE subject=%s OR object=%s ORDER BY id LIMIT 50) r
                    LEFT JOIN api.relationship_documentation d ON d.assertion_id=r.id
                """, (target,target)).fetchone()
                expected_totals, = c.execute("""
                    SELECT jsonb_agg(to_jsonb(g) ORDER BY g.currency,g.direction) FROM (
                        SELECT b.direction,b.currency,bool_or(u.id IS NOT NULL) AS unreconciled,
                            sum(b.amount)::text AS entity_total,count(*)::text AS entity_count,
                            count(*) FILTER(WHERE b.amount IS NULL)::text AS entity_unknown,
                            min(r.source_id::text) AS source_id
                        FROM api.entity_transfer_basis(%s) b JOIN api.relationship r ON r.id=b.assertion_id
                        LEFT JOIN api.unreconciled_assertion u ON u.id=b.assertion_id
                        GROUP BY b.direction,b.currency
                    ) g
                """, (target,)).fetchone()
                self.assertEqual(edges, expected_edges)
                self.assertEqual(totals, expected_totals)
                edge_ids = [edge["id"] for edge in edges if edge["currency"]]
                expected_fields = [row for row, in c.execute("""
                    SELECT to_jsonb(f) FROM (
                        SELECT t.assertion_id,t.category,n.category_label,n.quoted_purpose,n.indicator,n.undisclosed_payer
                        FROM api.transfer t LEFT JOIN api.transfer_diagram_entry n USING(assertion_id)
                        WHERE t.assertion_id=ANY(%s::uuid[]) ORDER BY t.assertion_id
                    ) f
                """, (edge_ids,))]
                self.assertEqual(transfer_fields, expected_fields)
                c.execute("RESET ROLE")
            c.execute("SET LOCAL ROLE em_reader")
            self.assertFalse(c.execute("""
                SELECT * FROM api.synthetic_organization_profile_records(%s)
            """, (target,)).fetchall())
            c.rollback()

    def test_five_comparable_known_values_and_period_exclusion(self):
        from decimal import Decimal
        from tests.test_accounting_properties import Line, write_filing, BOOKED
        with writer(self.db) as c:
            for i,payer in enumerate([1,2,3,4,9]):
                write_filing(c,80+i,1,Line(payer,18002,"USD",(i+1)*100,"accepted"))
                source=uid(20000+10*(80+i)+1)
                c.execute("SELECT core.record_entity_attribute('synthetic',%s,'registration_detail','organization_class','committee',%s,'test class',203406,'documented','accept')",(uid(payer),source))
                c.execute("SELECT core.record_entity_attribute('synthetic',%s,'registration_detail','jurisdiction','Fictional basin',%s,'test jurisdiction',203406,'documented','accept')",(uid(payer),source))
            c.execute("SET LOCAL ROLE em_demo_reader")
            row=c.execute("""SELECT value,population,placement,quartiles FROM api.organization_comparison(
                %s,'funds',%s,%s,NULL,NULL) WHERE fact='spending' AND unit='USD'""",([uid(3)],BOOKED,BOOKED)).fetchone()
            self.assertEqual(row[0:2],("3.00",5))
            self.assertEqual(row[2],Decimal("0.6"))
            self.assertEqual(row[3],[1,2,3,4,5])
            c.rollback()

    def test_trace_bound_preserves_full_receipt_denominator(self):
        from decimal import Decimal
        from tests.test_accounting_properties import Line, write_filing, BOOKED
        with writer(self.db) as c:
            for i,payer in enumerate([1,2,3,4,9,18001,18002,18003,18004]):
                write_filing(c,110+i,1,Line(payer,18002,"USD",100,"accepted"))
            c.execute("SET LOCAL ROLE em_demo_reader")
            receipts=c.execute("""SELECT payer,share FROM api.committee_receipt_trace(
                %s,NULL,%s,%s,NULL,NULL) WHERE step=1 ORDER BY payer""",([uid(18002)],BOOKED,BOOKED)).fetchall()
            self.assertEqual(len(receipts),8)
            self.assertTrue(all(r[1]==Decimal("11.1111") for r in receipts))
            self.assertNotIn(uid(18004),[str(r[0]) for r in receipts])
            c.rollback()

    def test_comparison_layers_match_the_receipt_trace_after_withdrawal(self):
        from tests.test_accounting_properties import Line, write_filing, BOOKED
        from tests.test_suppression import decision
        with writer(self.db) as c:
            claim = write_filing(c, 746, 1, Line(1, 18001, "USD", 100, "accepted"))
            write_filing(c, 747, 1, Line(18001, 18002, "USD", 100, "accepted"))
            c.execute("""SELECT core.record_entity_attribute('synthetic',%s,'registration_detail','organization_class',
                         'foundation',%s,'test class',203406,'documented','accept')""",
                      (uid(1),uid(20000+10*746+1)))
            for action in (None, "suppress", "release"):
                if action:
                    c.execute(decision("assertion", claim, action))
                c.execute("SET LOCAL ROLE em_demo_reader")
                self.assertEqual(c.execute("""
                    SELECT * FROM api.synthetic_committee_receipt_trace(%s)
                """, (uid(18002),)).fetchall(), c.execute("""
                    SELECT * FROM api.committee_receipt_trace(%s,NULL,NULL,NULL,NULL,NULL)
                """, ([uid(18002)],)).fetchall())
                for day in (None, BOOKED):
                    args = ([uid(18002)], day, day)
                    reference = c.execute("""
                        SELECT currency,(max(step)-1)::text,jsonb_agg(evidence ORDER BY step,visited)
                        FROM api.committee_receipt_trace(%s,'funds',%s,%s,NULL,NULL)
                        WHERE terminal='source' GROUP BY currency ORDER BY currency
                    """, args).fetchall()
                    current = c.execute("""
                        SELECT unit,value,evidence FROM api.organization_comparison(%s,'funds',%s,%s,NULL,NULL)
                        WHERE fact='committee_layers' ORDER BY unit
                    """, args).fetchall()
                    self.assertEqual(current, reference)
                    if day:
                        self.assertEqual([(unit,value) for unit,value,_ in current],
                                         [] if action == "suppress" else [("USD","1")])
                c.execute("RESET ROLE")
            c.rollback()

    def test_live_profile_diagram_matches_complete_currency_populations(self):
        from tests.test_accounting_properties import Line, write_filing
        from tests.test_suppression import decision

        payers = [uid(id) for id in (1,2,3,18001,18002)]
        currencies = ['USD','EUR','GBP']
        cutoffs = (1 / 3,2 / 3)
        query = "SELECT * FROM api.synthetic_profile_diagram_basis(%s,%s,%s,%s) ORDER BY 1,2"
        with writer(self.db) as c:
            for key, revision, line in (
                (110,1,Line(1,2,'USD',188000,'accepted')),
                (110,2,Line(2,3,'EUR',-81210,'accepted')),
                (111,1,Line(1,2,'GBP',None,'accepted')),
                (112,1,Line(1,3,'EUR',15555,'accepted')),
                (112,2,Line(1,2,'EUR',10000,'held')),
                (113,1,Line(1,2,'GBP',100000,'challenged')),
            ):
                write_filing(c,key,revision,line)
            for action in (None,'suppress','release'):
                if action:
                    c.execute(decision('source',uid(21102),action))
                c.execute('SET LOCAL ROLE em_demo_reader')
                actual = c.execute(query,(payers,currencies,*cutoffs)).fetchall()
                expected = c.execute("""
                    WITH eligible AS MATERIALIZED (SELECT payer,currency,amount FROM api.transfer WHERE currency=ANY(%s)),
                    cutoffs AS (
                        SELECT currency,percentile_disc(ARRAY[%s,%s]::double precision[])
                            WITHIN GROUP (ORDER BY abs(amount)) cut
                        FROM eligible WHERE amount IS NOT NULL GROUP BY currency
                    ), totals AS (
                        SELECT payer,currency,sum(abs(amount)) gross,bool_and(amount IS NOT NULL) complete
                        FROM eligible WHERE payer=ANY(%s) GROUP BY payer,currency
                    )
                    SELECT t.payer,t.currency,c.cut[1],c.cut[2],t.gross,t.complete
                    FROM totals t LEFT JOIN cutoffs c USING(currency) ORDER BY 1,2
                """,(currencies,*cutoffs,payers)).fetchall()
                self.assertEqual(actual,expected,action)
                comparison, diagram = c.execute("""
                    SELECT * FROM api.synthetic_profile_analysis(%s,%s,%s,%s,%s)
                """, (uid(18002),payers,currencies,*cutoffs)).fetchone()
                self.assertEqual(diagram, [
                    dict(payer=str(payer),currency=currency,small=None if small is None else str(small),
                         medium=None if medium is None else str(medium),gross=None if gross is None else str(gross),
                         complete=complete)
                    for payer,currency,small,medium,gross,complete in expected
                ])
                reference, = c.execute("""
                    SELECT jsonb_agg(to_jsonb(c) ORDER BY c.entity_id,c.fact,c.unit,c.value) FROM (
                        SELECT entity_id,entity_name,org_class,jurisdiction,fact,unit,value,
                            population::text,placement::text,
                            CASE WHEN quartiles IS NOT NULL THEN ARRAY(
                                SELECT trim_scale(q.value)::text FROM unnest(quartiles) WITH ORDINALITY q(value,ordinal)
                                ORDER BY q.ordinal
                            ) END AS quartiles,evidence
                        FROM api.organization_comparison(ARRAY[%s::uuid],NULL,NULL,NULL,NULL,NULL)
                    ) c
                """, (uid(18002),)).fetchone()
                self.assertEqual(comparison, reference, action)
                c.execute('RESET ROLE')
            c.execute('SET LOCAL ROLE em_reader')
            self.assertEqual(c.execute(query,(payers,currencies,*cutoffs)).fetchall(),[])
            self.assertEqual(c.execute("""
                SELECT * FROM api.synthetic_profile_analysis(%s,%s,%s,%s,%s)
            """, (uid(18002),payers,currencies,*cutoffs)).fetchone(), ([],[]))
            c.rollback()

    def test_live_profile_comparison_matches_the_current_reader_through_withdrawal(self):
        from scripts.build_watch import pointers
        from tests.test_suppression import decision

        targets = [uid(18001),uid(18002)]
        arguments = (targets,None,None,None,None,None)
        with writer(self.db) as c:
            for action in (None,'suppress','release'):
                if action:
                    c.execute(decision('source',uid(18202),action))
                c.execute('SET LOCAL ROLE em_demo_reader')
                previous = c.execute("SELECT * FROM api.organization_comparison(%s,%s,%s,%s,%s,%s)",arguments).fetchall()
                current = c.execute("SELECT * FROM api.synthetic_profile_comparison(%s,%s,%s,%s,%s,%s)",arguments).fetchall()
                self.assertCountEqual(current,previous)
                self.assertTrue(current)
                cited_sources = {pointer['source_id'] for row in current for pointer in pointers(row[-1])}
                self.assertEqual(uid(18202) in cited_sources,action!='suppress')
                c.execute('RESET ROLE')
            c.execute('SET LOCAL ROLE em_reader')
            self.assertFalse(c.execute("SELECT * FROM api.synthetic_profile_comparison(%s,%s,%s,%s,%s,%s)",arguments).fetchall())
            c.rollback()

    def test_scoped_cash_matches_the_reviewed_relationship_and_filing(self):
        """The shorter join must preserve amounts, date precision and locators."""
        from tests.test_suppression import decision
        with writer(self.db) as connection:
            for withdrawn in (False, True):
                if withdrawn:
                    connection.execute(decision("source",uid(18202)))
                for role in ("em_reader", "em_demo_reader"):
                    connection.execute("SET LOCAL ROLE " + role)
                    for scope in (
                        (None,None,None,None,None),
                        ("funds","2025-01-01","2025-12-31",None,None),
                        ("funds",None,None,"Fictional North","funding_origin"),
                    ):
                        previous = connection.execute("""
                            SELECT t.assertion_id,t.payer,t.payee,t.amount,t.currency,t.booked_on,r.source_id
                            FROM api.transfer t JOIN api.relationship r ON r.id=t.assertion_id
                            WHERE r.classification='documented' AND NOT r.challenged
                              AND (%(category)s::text IS NULL OR r.predicate=%(category)s)
                              AND api.matches_period(r.filter_start_period,r.filter_end_period,%(first)s,%(last)s)
                              AND ((%(place)s::text IS NULL AND %(role)s::text IS NULL) OR EXISTS (
                                SELECT FROM api.place p WHERE p.assertion_id=r.id
                                AND api.matches_place(%(place)s,p.place_id,p.place) AND (%(role)s IS NULL OR p.role=%(role)s)))
                            ORDER BY t.assertion_id""",dict(zip(("category","first","last","place","role"),scope))).fetchall()
                        current = connection.execute("""
                            SELECT * FROM api.scoped_org_transfers(%s,%s,%s,%s,%s)
                            ORDER BY assertion_id""",scope).fetchall()
                        self.assertEqual(current,previous,(role,scope,withdrawn))
                    connection.execute("RESET ROLE")
            connection.rollback()
