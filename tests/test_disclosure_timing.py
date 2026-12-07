from decimal import Decimal
import unittest
from uuid import uuid4
from scripts.db import load_demo, migrate, psql, start, writer
from tests.test_data import uid
from tests.test_suppression import decision


def disclosure_facts(connection, target, day):
    original = connection.execute("SELECT * FROM api.organization_disclosure(%s,%s)", (target,day)).fetchall()
    bounded = connection.execute("""SELECT * FROM api.synthetic_organization_disclosure_transfers(%s,%s)
        UNION ALL SELECT * FROM api.organization_disclosure_details(%s,%s)""", (target,day,target,day)).fetchall()
    return original, bounded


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
                original, bounded = disclosure_facts(c,uid(18001),day)
                self.assertCountEqual(bounded, original)
                return [(fact,unit,value,locator) for snapshot,fact,unit,value,_,locator,_,_ in original
                        if snapshot=='chosen']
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
            c.execute('RESET ROLE')
            c.execute(decision('source',uid(18202),'release'))
            c.execute('SET LOCAL ROLE em_demo_reader')
            self.assertIn(('receipts','USD','1000','receipt'),facts('2025-05-15'))
            c.rollback()

    def test_partial_period_and_missing_release(self):
        with writer(self.db) as c:
            c.execute('SET LOCAL ROLE em_demo_reader')
            self.assertEqual(c.execute("""SELECT api.fact_on_file('2025-04-15',NULL,'2025-04','2025-04-02'),
                 api.fact_on_file('2025-04-30',NULL,'2025-04','2025-04-02'),
                 api.fact_on_file('2025-04-30',NULL,'2025-04',NULL)""").fetchone(),(False,True,False))
            self.assertFalse(c.execute("""SELECT * FROM api.organization_disclosure(%s,'2025-04-30')
                WHERE snapshot='chosen'""",(uid(1),)).fetchall())

    def test_compiled_formation_amendment_uses_its_release_date(self):
        entity, amendment = uid(18001), uid(18299)
        locator = "registration.formation"
        with writer(self.db) as c:
            c.execute("""INSERT INTO core.source_record
                SELECT (jsonb_populate_record(NULL::core.source_record,to_jsonb(s)||jsonb_build_object(
                    'id',%s::uuid,'source_key','Amended fictional formation','retrieved_at','2025-06-10T08:00:00Z',
                    'filed_on','2025-06-10','published_on','2025-06-10',
                    'original',jsonb_build_object('registration',jsonb_build_object('formation','2025-03-20'))))).*
                FROM core.source_record s WHERE s.dataset='synthetic' AND s.id=%s""", (amendment,uid(18201)))
            c.execute("""SELECT core.record_entity_attribute('synthetic',%s,'registration_detail','formation',
                '2025-03-20',%s,%s,202506,'documented','accept')""",(entity,amendment,locator))
            c.execute("INSERT INTO core.filing_clock VALUES ('synthetic',%s,'2025-06-10 08:00+00','header')",(amendment,))
            c.execute("""INSERT INTO core.fact_release SELECT 'synthetic',%s,
                'attribute/'||core.attribute_reference(%s,'registration_detail','formation',%s,%s),
                '2025-06-12 09:00+00'""",(amendment,entity,amendment,locator))
            c.execute('SET LOCAL ROLE em_demo_reader')
            history, = c.execute("""SELECT jsonb_agg(to_jsonb(a))::text FROM api.disclosure_attribute a
                WHERE entity_id=%s AND attribute='registration_detail' AND series='formation'""",(entity,)).fetchone()
            for day, value, source in (('2025-06-11','2025-04-01',uid(18201)),('2025-06-12','2025-03-20',amendment)):
                compiled = c.execute("""SELECT * FROM api.profile_disclosure_detail_facts(%s,%s::jsonb,'[]')
                    ORDER BY snapshot""",(day,history)).fetchall()
                live = c.execute("""SELECT * FROM api.organization_disclosure_details(%s,%s)
                    WHERE fact='formation' ORDER BY snapshot""",(entity,day)).fetchall()
                self.assertEqual(compiled,live)
                self.assertEqual([(row[0],row[3],str(row[4])) for row in compiled],
                                 [('chosen',value,source),('current','2025-03-20',amendment)])
            c.rollback()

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
            c.execute('SET LOCAL ROLE em_funding_lookup')
            history, = c.execute("""
                SELECT jsonb_agg(to_jsonb(t))::text FROM core.synthetic_profile_transfer_history t
                WHERE t.payer=%s OR t.payee=%s
            """,(uid(18001),uid(18001))).fetchone()
            self.assertEqual(c.execute("""SELECT
                has_table_privilege('em_demo_reader','core.synthetic_profile_transfer_history','SELECT'),
                has_table_privilege('em_reader','core.synthetic_profile_transfer_history','SELECT')""").fetchone(), (False,False))
            c.execute('SET LOCAL ROLE em_demo_reader')
            for day,expected in [('2034-06-11',[]),('2034-06-12',['15.00']),('2034-06-15',['18.00'])]:
                original, bounded = disclosure_facts(c,uid(18001),day)
                self.assertCountEqual(bounded, original)
                cached = c.execute("""
                    SELECT * FROM api.profile_disclosure_transfer_facts(%s,%s,%s::jsonb)
                """,(uid(18001),day,history)).fetchall()
                self.assertCountEqual(cached, [row for row in bounded if row[1] in ('spending','receipts')])
                self.assertEqual([value for snapshot,fact,unit,value,*_ in bounded
                                  if (snapshot,fact,unit)==('chosen','spending','GBP')],expected)
            c.rollback()
