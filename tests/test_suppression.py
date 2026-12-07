import unittest
from uuid import uuid4

from scripts.db import load_demo, migrate, psql, start
from tests.test_data import uid


def decision(kind, target, action="suppress", notice=False):
    return f"""INSERT INTO core.suppression_event(dataset,kind,target_id,action,reason,explanation,decided_by,show_notice)
        VALUES('synthetic','{kind}','{target}','{action}','correction','Fixture correction evidence',
            'Fixture editor',{str(notice).lower()});"""


class Suppression(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        start()
        cls.db = "em_test_" + uuid4().hex
        psql("CREATE DATABASE " + cls.db, "postgres")
        cls.addClassCleanup(psql, "DROP DATABASE " + cls.db, "postgres")
        migrate(cls.db)
        load_demo(cls.db)

    def test_source_family_and_withdrawn_challenge(self):
        result = psql(f"""BEGIN;
          {decision('source',uid(101),notice=True)}
          SET LOCAL ROLE em_demo_reader;
          SELECT count(*) FROM api.source WHERE source_key='Transfer Ledger 1';
          SELECT count(*) FROM api.suppression_notice WHERE target_kind='source';
          SELECT count(*) FROM api.transfer WHERE namespace='fixture';
          SELECT count(*) FROM api.transfer_diagram_entry WHERE source_id='{uid(18200)}';
          RESET ROLE;
          {decision('source',uid(102),'release')}
          {decision('source',uid(103))}
          SET LOCAL ROLE em_demo_reader;
          SELECT count(*) FROM api.source WHERE source_key='Transfer Ledger 1';
          SELECT count(*) FROM api.relationship WHERE id='{uid(213)}';
          SELECT count(*) FROM api.suppression_notice;
          SET LOCAL ROLE em_reader;
          SELECT count(*) FROM api.suppression_notice;
          ROLLBACK;""", self.db)
        self.assertEqual(result.stdout.strip().splitlines(), ["0","2","0","4","2","0","0","0"])

    def test_diagram_entries_follow_filing_withdrawal_and_reader_scope(self):
        result = psql(f"""BEGIN;
          SET LOCAL ROLE em_reader;
          SELECT count(*) FROM api.transfer_diagram_entry WHERE source_id='{uid(18200)}';
          RESET ROLE;
          {decision('source',uid(18200))}
          SET LOCAL ROLE em_demo_reader;
          SELECT count(*) FROM api.transfer_diagram_entry WHERE source_id='{uid(18200)}';
          SELECT count(*) FROM api.transfer WHERE namespace='fixture';
          RESET ROLE;
          {decision('source',uid(18200),'release')}
          SET LOCAL ROLE em_demo_reader;
          SELECT count(*) FROM api.transfer_diagram_entry WHERE source_id='{uid(18200)}';
          ROLLBACK;""", self.db)
        self.assertEqual(result.stdout.strip().splitlines(), ["0", "0", "5", "4"])

    def test_attribute_family_hides_current_and_historical_names(self):
        attr = psql(f"""SET ROLE em_demo_reader; SELECT id FROM api.entity_attribute
            WHERE entity_id='{uid(2)}' AND attribute='name' AND NOT is_current""",self.db).stdout.strip()
        result = psql(f"""BEGIN;
          {decision('attribute',attr,notice=True)}
          SET LOCAL ROLE em_demo_reader;
          SELECT count(*) FROM api.entity WHERE id='{uid(2)}';
          SELECT count(*) FROM api.alias WHERE entity_id='{uid(2)}';
          SELECT count(*) FROM api.relationship WHERE subject='{uid(2)}' OR object='{uid(2)}';
          SELECT count(*) FROM api.entity WHERE id='{uid(3)}';
          SELECT count(*) FROM api.suppression_notice WHERE target_kind='entity' AND target_id='{uid(2)}';
          RESET ROLE;
          {decision('attribute',attr,'release')}
          SET LOCAL ROLE em_demo_reader;
          SELECT count(*) FROM api.entity_attribute WHERE entity_id='{uid(2)}' AND attribute='name';
          ROLLBACK;""",self.db)
        self.assertEqual(result.stdout.strip().splitlines(),["0","0","0","1","1","2"])

    def test_entity_removes_references_and_private_decisions_remain_immutable(self):
        result = psql(f"""BEGIN;
          {decision('entity',uid(2))}
          SET LOCAL ROLE em_demo_reader;
          SELECT count(*) FROM api.entity WHERE id='{uid(2)}';
          SELECT count(*) FROM api.transfer WHERE payer='{uid(2)}' OR payee='{uid(2)}';
          SELECT count(*) FROM api.beneficiary_statement WHERE beneficiary_id='{uid(2)}';
          SELECT count(*) FROM api.suppression_notice;
          RESET ROLE;
          SELECT count(*) FROM core.entity WHERE id='{uid(2)}';
          ROLLBACK;""",self.db)
        self.assertEqual(result.stdout.strip().splitlines(),["0","0","0","0","1"])
        with self.assertRaisesRegex(RuntimeError,"requires a change of state"):
            psql("BEGIN;"+decision('assertion',uid(201),'release'),self.db)
        with self.assertRaisesRegex(RuntimeError,"Append a new version"):
            psql("BEGIN;"+decision('assertion',uid(202))+"DELETE FROM core.suppression_event",self.db)
