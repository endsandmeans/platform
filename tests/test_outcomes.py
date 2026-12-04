import unittest
from uuid import uuid4
from scripts.db import load_demo, migrate, psql, start
from tests.test_data import uid


class OutcomeEvidence(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        start()
        cls.db = "em_test_" + uuid4().hex
        psql("CREATE DATABASE " + cls.db, "postgres")
        cls.addClassCleanup(psql, "DROP DATABASE " + cls.db, "postgres")
        migrate(cls.db)
        load_demo(cls.db)

    def query(self, sql):
        return psql(sql, self.db).stdout.strip()

    def test_source_date_and_issuer_gate(self):
        # Correct source type alone cannot qualify an event from the wrong issuer.
        self.assertEqual(self.query(f"""
          BEGIN;
          INSERT INTO core.source_record SELECT (jsonb_populate_record(NULL::core.source_record,
            to_jsonb(s)||jsonb_build_object('id','{uid(803)}','publisher','Fictional unofficial observer'))).*
            FROM core.source_record s WHERE id='{uid(109)}';
          INSERT INTO core.source_record SELECT (jsonb_populate_record(NULL::core.source_record,
            to_jsonb(s)||jsonb_build_object('id','{uid(804)}','version',2,'original',
            jsonb_set(jsonb_set(s.original,'{{official_events,0,occurred_on}}','"2025-02-30"'),
            '{{official_events,1,event_type}}','"funding_success"')))).*
            FROM core.source_record s WHERE id='{uid(109)}';
          SET LOCAL ROLE em_demo_reader;
          SELECT count(*) FROM api.recorded_outcome WHERE is_current;
          SELECT count(DISTINCT ordinal) FROM api.recorded_outcome WHERE NOT is_current;
          SET LOCAL ROLE em_reader;
          SELECT count(*) FROM api.recorded_outcome;
          ROLLBACK;
        """), "0\n2\n0")

    def test_event_period_preserves_quarter(self):
        self.assertEqual(self.query(f"""
          BEGIN;
          INSERT INTO core.source_record SELECT (jsonb_populate_record(NULL::core.source_record,
            to_jsonb(s)||jsonb_build_object('id','{uid(808)}','version',2,'original',
            jsonb_set(s.original,'{{official_events,0,occurred_on}}','"2025-Q2"')))).*
            FROM core.source_record s WHERE id='{uid(109)}';
          SET LOCAL ROLE em_demo_reader;
          SELECT DISTINCT occurred_on,event_period,event_precision FROM api.recorded_outcome
            WHERE source_id='{uid(808)}' AND ordinal=1;
          ROLLBACK;
        """), "|2025-Q2|quarter")

    def test_beneficiary_requires_exact_source_statement_and_classification(self):
        self.assertEqual(self.query(f"""
          BEGIN;
          INSERT INTO core.source_record SELECT (jsonb_populate_record(NULL::core.source_record,
            to_jsonb(s)||jsonb_build_object('id','{uid(805)}','version',2,'original',
            jsonb_set(s.original,'{{beneficiary_statements,0}}',
                (s.original#>'{{beneficiary_statements,0}}')-'statement')))).*
            FROM core.source_record s WHERE id='{uid(110)}';
          SET LOCAL ROLE em_demo_reader;
          SELECT classification,source_kind,predicate FROM api.beneficiary_statement;
          SELECT count(*) FROM api.beneficiary_statement WHERE is_current;
          ROLLBACK;
        """), "reported|secondary|potentially_benefits_from\n0")

    def test_unstructured_outcomes_and_causal_edges_cannot_be_inserted(self):
        with self.assertRaisesRegex(RuntimeError, "outcome_requires_official_event"):
            self.query(f"""INSERT INTO core.entity(dataset,id,kind,name,publishable)
                VALUES('synthetic','{uid(806)}','outcome','Unsupported outcome',true)""")
        for predicate in ('causes','potentially_benefits_from'):
            with self.assertRaisesRegex(RuntimeError, "beneficiary_requires_source_statement"):
                self.query(f"""BEGIN; INSERT INTO core.relationship_type VALUES ('{predicate}');
                    INSERT INTO core.assertion SELECT (jsonb_populate_record(NULL::core.assertion,
                    to_jsonb(a)||jsonb_build_object('id','{uid(807)}','claim_key','{uid(807)}','predicate','{predicate}'))).*
                    FROM core.assertion a WHERE id='{uid(203)}'; ROLLBACK""")
