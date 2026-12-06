import unittest
from uuid import uuid4

from scripts.db import load_demo, migrate, psql, start, writer
from tests.test_data import uid

PERSON, INSTITUTION, CAPACITY = uid(7), uid(2), uid(114)


class PersonPublication(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        start()
        cls.db = "em_test_" + uuid4().hex
        psql("CREATE DATABASE " + cls.db, "postgres")
        cls.addClassCleanup(psql, "DROP DATABASE " + cls.db, "postgres")
        migrate(cls.db)
        load_demo(cls.db)

    def test_source_export_matches_individual_filing_decisions(self):
        with writer(self.db) as db:
            expected = dict(db.execute("""
                SELECT s.id,(t.policy->>'allow_export')::boolean AND (t.policy->>'allow_redistribution')::boolean
                    AND NOT EXISTS (SELECT FROM core.person_documents d WHERE (d.dataset,d.source_id)=(s.dataset,s.id)
                        AND NOT EXISTS (SELECT FROM core.synthetic_shared_document reviewed
                            WHERE (reviewed.dataset,reviewed.source_id)=(s.dataset,s.id)))
                FROM core.source_record s JOIN core.admitted_terms t USING(terms_key) WHERE s.dataset='synthetic'
            """).fetchall())
            shared = {row[0] for row in db.execute("SELECT source_id FROM core.synthetic_shared_document")}
            db.execute("SET LOCAL ROLE em_demo_reader")
            visible = dict(db.execute("SELECT id,export_allowed FROM api.source").fetchall())
            self.assertEqual(set(visible.values()), {True, False})
            self.assertEqual(visible, {source:expected[source] for source in visible})
            self.assertTrue(any(visible.get(source) for source in shared))

    def test_capacity_is_exact_current_evidence_and_excluded_from_export(self):
        with writer(self.db) as db:
            db.execute("SET LOCAL ROLE em_demo_reader")
            self.assertEqual(db.execute("SELECT role,source_id::text,institution_id::text FROM api.person_capacity").fetchall(),
                             [("Director",CAPACITY,INSTITUTION)])
            self.assertFalse(db.execute("SELECT export_allowed FROM api.source WHERE id=%s",(CAPACITY,)).fetchone()[0])
            role = db.execute("SELECT value,source_id::text,locator FROM api.entity_attribute WHERE entity_id=%s AND attribute='leadership_role'",(PERSON,)).fetchone()
            self.assertEqual(role,("Director",CAPACITY,"public_capacity.role"))
            db.execute("RESET ROLE")
            db.execute("INSERT INTO core.source_record SELECT (jsonb_populate_record(NULL::core.source_record,to_jsonb(s)||jsonb_build_object('id',%s::text,'version',2,'original','{}'::jsonb))).* FROM core.source_record s WHERE id=%s",(str(uuid4()),CAPACITY))
            db.execute("SET LOCAL ROLE em_demo_reader")
            self.assertEqual(db.execute("SELECT id FROM api.entity WHERE id=%s",(PERSON,)).fetchall(),[])
            self.assertEqual(db.execute("SELECT id FROM api.relationship WHERE %s IN(subject,object)",(PERSON,)).fetchall(),[])
            db.rollback()

    def test_private_fields_and_real_person_ingestion_are_refused(self):
        cases = [
            ("INSERT INTO core.entity(dataset,kind,name,publishable) VALUES ('public_record','person','Fictional test subject',true)", (), "approved people policy"),
            ("INSERT INTO core.external_id VALUES ('synthetic','private','placeholder',%s)",(PERSON,), "Personal identifiers"),
            ("SELECT core.record_entity_attribute('synthetic',%s,'address','','placeholder',%s,'private field',2025,'documented','accept')",(PERSON,CAPACITY),"capacity"),
            ("INSERT INTO core.source_record SELECT (jsonb_populate_record(NULL::core.source_record,to_jsonb(s)||jsonb_build_object('id',%s::text,'version',2,'original',s.original||jsonb_build_object('private_contact','placeholder')))).* FROM core.source_record s WHERE id=%s", (str(uuid4()),CAPACITY),"institutional statement"),
        ]
        for sql, params, message in cases:
            with self.subTest(message=message), self.assertRaisesRegex(RuntimeError,message), writer(self.db) as db:
                db.execute(sql,params)
