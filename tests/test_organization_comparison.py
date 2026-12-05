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
