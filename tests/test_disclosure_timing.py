from decimal import Decimal
import unittest
from uuid import uuid4
from scripts.db import load_demo, migrate, psql, start, writer
from tests.test_data import uid
from tests.test_suppression import decision


class DisclosureTiming(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        start()
        cls.db='em_test_'+uuid4().hex
        psql('CREATE DATABASE '+cls.db,'postgres')
        cls.addClassCleanup(psql,'DROP DATABASE '+cls.db,'postgres')
        migrate(cls.db)
        load_demo(cls.db)

    def test_independent_clocks_calendar_and_withdrawal(self):
        with writer(self.db) as c:
            c.execute('SET LOCAL ROLE em_demo_reader')
            def facts(day):
                return c.execute("""SELECT fact,unit,value,locator FROM api.organization_disclosure(%s,%s)
                    WHERE snapshot='chosen'""",(uid(18001),day)).fetchall()
            early = facts('2025-05-06')
            self.assertEqual(sum(Decimal(v) for f,u,v,l in early if f=='spending' and u=='USD'),1000)
            self.assertIn('2025-05-12',[v for f,u,v,l in early if f=='report_due'])
            self.assertFalse(any(f=='receipts' for f,u,v,l in facts('2025-05-14')))
            self.assertIn(('receipts','USD','1000','receipt'),facts('2025-05-15'))
            version=c.execute('SELECT data_version FROM api.data_version').fetchone()
            self.assertEqual(c.execute('SELECT locator FROM api.disclosure_reference').fetchall(),[('receipt.earlier_report_line',)])
            c.execute('RESET ROLE')
            c.execute(decision('source',uid(18202)))
            c.execute('SET LOCAL ROLE em_demo_reader')
            self.assertFalse(any(f=='receipts' for f,u,v,l in facts('2025-05-15')))
            self.assertFalse(c.execute('SELECT * FROM api.disclosure_reference').fetchall())
            self.assertNotEqual(version,c.execute('SELECT data_version FROM api.data_version').fetchone())
            c.execute('RESET ROLE')
            c.execute('SET LOCAL ROLE em_reader')
            self.assertFalse(facts('2025-05-15'))
            c.rollback()

    def test_partial_period_and_missing_release(self):
        with writer(self.db) as c:
            c.execute('SET LOCAL ROLE em_demo_reader')
            self.assertEqual(c.execute("""SELECT api.fact_on_file('2025-04-15',NULL,'2025-04','2025-04-02'),
                 api.fact_on_file('2025-04-30',NULL,'2025-04','2025-04-02'),
                 api.fact_on_file('2025-04-30',NULL,'2025-04',NULL)""").fetchone(),(False,True,False))
            self.assertFalse(c.execute("""SELECT * FROM api.organization_disclosure(%s,'2025-04-30')
                WHERE snapshot='chosen'""",(uid(1),)).fetchall())

    def test_filing_clock_lookup_matches_published_facts(self):
        with writer(self.db) as c:
            c.execute("SET LOCAL ROLE em_demo_reader")

            def clocks(view, source):
                return c.execute(f"SELECT * FROM {view} WHERE source_id=%s ORDER BY locator,fact_key",(source,)).fetchall()

            attributes = c.execute("SELECT DISTINCT source_id FROM api.fact_clock WHERE fact_key LIKE 'attribute/%'").fetchall()
            self.assertTrue(attributes)
            for source in [row[0] for row in attributes]+[uid(18202),uid(19004)]:
                published = clocks("api.fact_clock", source)
                self.assertTrue(published, source)
                self.assertEqual(clocks("api.filing_fact_clock", source), published)
            c.execute("RESET ROLE")
            c.execute(decision("source",uid(18202)))
            c.execute("SET LOCAL ROLE em_demo_reader")
            self.assertEqual(clocks("api.filing_fact_clock", uid(18202)), [])
            c.rollback()

    def test_amendment_replaces_the_amount_only_on_its_release_day(self):
        from tests.test_accounting_properties import Line, write_filing
        with writer(self.db) as c:
            for revision,cents,day in [(1,1500,12),(2,1800,15)]:
                assertion=write_filing(c,110,revision,Line(18001,18002,'GBP',cents,'accepted'))
                source=uid(20000+1100+revision)
                stamp=f'2034-06-{day} 14:00+00'
                c.execute("INSERT INTO core.filing_clock VALUES ('synthetic',%s,%s,'header')",(source,stamp))
                c.execute("INSERT INTO core.fact_release VALUES ('synthetic',%s,%s,%s)",(source,'assertion/'+assertion,stamp))
            c.execute('SET LOCAL ROLE em_demo_reader')
            for day,expected in [('2034-06-11',[]),('2034-06-12',['15.00']),('2034-06-15',['18.00'])]:
                rows=c.execute("""SELECT value FROM api.organization_disclosure(%s,%s)
                    WHERE snapshot='chosen' AND fact='spending' AND unit='GBP'""",(uid(18001),day)).fetchall()
                self.assertEqual([row[0] for row in rows],expected)
            c.rollback()
