import unittest
from datetime import date, timedelta
from unittest.mock import patch
from uuid import uuid4
from scripts.db import load_demo, migrate, psql, start, writer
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
