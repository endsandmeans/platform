import unittest
from uuid import uuid4
from scripts.db import load_demo, migrate, psql, start
from tests.test_data import uid


class SourcedObjectives(unittest.TestCase):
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

    def test_forms_and_reader_boundary(self):
        self.assertEqual(self.query("""
            SET ROLE em_demo_reader;
            SELECT form,locator,coalesce(quotation,definition,'') FROM api.stated_objective ORDER BY ordinal;
            SET ROLE em_reader;
            SELECT count(*) FROM api.stated_objective;
        """).splitlines(), [
            "quotation|objective_entries[0]|We maintain the fictional tidal archive in its original order.",
            "code|objective_entries[1]|The register assigns this code to projects that publish a finding aid.",
            "not_disclosed|objective_entries[2]|", "0",
        ])

    def test_incomplete_superseding_record_and_withdrawn_permission_close_display(self):
        # The new source omits the code definition. No older declaration can fill it in.
        self.assertEqual(self.query(f"""
            BEGIN;
            INSERT INTO core.source_record SELECT (jsonb_populate_record(NULL::core.source_record,
                to_jsonb(s)||jsonb_build_object('id','{uid(108)}','version',2,'original',
                  jsonb_set(s.original,'{{objective_entries,1}}',(s.original#>'{{objective_entries,1}}')-'code_definition')))).*
                FROM core.source_record s WHERE id='{uid(106)}';
            SET LOCAL ROLE em_demo_reader;
            SELECT count(*) FROM api.stated_objective WHERE form='code';
            SELECT count(*) FROM api.objective_source_entry WHERE form='code' AND source_id='{uid(106)}';
            SELECT count(*) FROM api.stated_objective WHERE entity_id='{uid(4)}';
            RESET ROLE;
            UPDATE core.source_terms SET policy=policy-'objective_fields' WHERE terms_key='synthetic';
            SET LOCAL ROLE em_demo_reader;
            SELECT count(*) FROM api.stated_objective;
            ROLLBACK;
        """), "0\n1\n0\n0")

    def test_generic_entity_and_relationship_cannot_publish_objectives(self):
        with self.assertRaisesRegex(RuntimeError, "objective_requires_source_fields"):
            self.query(f"""INSERT INTO core.entity(dataset,id,kind,name,publishable)
                VALUES('synthetic','{uid(800)}','objective','Unsupported objective',true)""")
        with self.assertRaisesRegex(RuntimeError, "objective_assignment_requires_source_fields"):
            self.query(f"""INSERT INTO core.assertion SELECT (jsonb_populate_record(NULL::core.assertion,
                to_jsonb(a)||jsonb_build_object('id','{uid(801)}','claim_key','{uid(801)}','predicate','pursues'))).*
                FROM core.assertion a WHERE id='{uid(203)}'""")
