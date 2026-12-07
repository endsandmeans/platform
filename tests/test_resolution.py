import unittest
from uuid import uuid4
from scripts.db import load_demo, migrate, psql, start, writer
from tests.test_accounting_properties import Line, write_filing
from tests.test_data import uid
from tests.test_suppression import decision as suppress


def observe(entity, source, identifier, name=None):
    identity = f"||jsonb_build_object('name','{name}','type','organization')" if name else ""
    reviewed = f"""
    SELECT core.record_entity_attribute('synthetic','{uid(entity)}','name','','{name}',
       '{uid(source)}','name',203001,'documented','accept');
    SELECT core.record_entity_attribute('synthetic','{uid(entity)}','type','','organization',
       '{uid(source)}','type',203001,'documented','accept');
    """ if name else ""
    return f"""
    INSERT INTO core.source_record SELECT (jsonb_populate_record(NULL::core.source_record,to_jsonb(s)||
       jsonb_build_object('id','{uid(source)}','source_key','Fictional registration {source}','version',1,
       'original',jsonb_build_object('fixture_registration_id','{identifier}'){identity}))).*
       FROM core.source_record s WHERE id='{uid(102)}';
    INSERT INTO core.entity_source VALUES ('synthetic','{uid(entity)}','{uid(source)}');
    SELECT core.record_entity_attribute('synthetic','{uid(entity)}','registration_detail','fictional-id',
       '{identifier}','{uid(source)}','fixture_registration_id',203001,'documented','accept');
    {reviewed}
    """


def decide(action, survivor=2):
    return f"""INSERT INTO core.entity_match_decision(dataset,candidate_id,decision,survivor,decided_by,basis)
        SELECT dataset,id,'{action}','{uid(survivor)}','Fixture editor','Compared the two independent register entries'
        FROM core.entity_match_candidate WHERE identifier='FX-42';"""


class EntityResolution(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        start()
        cls.db="em_test_"+uuid4().hex
        psql("CREATE DATABASE "+cls.db,"postgres")
        cls.addClassCleanup(psql,"DROP DATABASE "+cls.db,"postgres")
        migrate(cls.db)
        load_demo(cls.db)

    def test_redirect_lookup_has_a_function_local_planner_setting(self):
        with writer(self.db) as connection:
            settings, = connection.execute("""
                SELECT proconfig FROM pg_proc
                WHERE oid='api.read_entity_redirects()'::regprocedure
            """).fetchone()
            self.assertIn("enable_mergejoin=on", settings or [])

    def test_identifier_evidence_merge_provenance_and_split(self):
        result=psql(f"""BEGIN;
          SELECT count(*) FROM core.entity_match_candidate;
          {observe(2,851,'FX-42')}{observe(3,852,'FX-42')}
          SELECT method,method_version FROM core.entity_match_candidate;
          {decide('merge')}
          SET LOCAL ROLE em_demo_reader;
          SELECT origin,survivor FROM api.entity_redirect;
          SELECT count(*) FROM api.entity WHERE id='{uid(3)}';
          SELECT subject=object,amount FROM api.relationship JOIN api.transfer ON assertion_id=id WHERE id='{uid(203)}';
          SELECT count(*) FROM api.entity_attribute WHERE entity_id='{uid(2)}' AND value='Organization 10' AND NOT is_current;
          SELECT attributes IS NULL,dated_attributes IS NULL
          FROM api.synthetic_profile_attribute_inputs('{uid(2)}');
          SELECT count(*) FROM api.stated_objective WHERE entity_id='{uid(2)}';
          RESET ROLE;
          {suppress('source',uid(852))}
          SET LOCAL ROLE em_demo_reader; SELECT count(*) FROM api.entity_redirect; RESET ROLE;
          {suppress('source',uid(852),'release')}
          {decide('split')}
          SET LOCAL ROLE em_demo_reader;
          SELECT count(*) FROM api.entity_redirect;
          SELECT count(*) FROM api.entity WHERE id='{uid(3)}';
          SELECT attributes IS NOT NULL,dated_attributes IS NOT NULL
          FROM api.synthetic_profile_attribute_inputs('{uid(3)}');
          SELECT subject=object,amount FROM api.relationship JOIN api.transfer ON assertion_id=id WHERE id='{uid(203)}';
          RESET ROLE;
          SELECT string_agg(decision,',' ORDER BY revision) FROM core.entity_match_decision;
          ROLLBACK;""",self.db)
        lines=result.stdout.strip().splitlines()
        self.assertEqual(lines[0],"0")
        self.assertEqual(lines[3:],["exact-source-identifier|1",uid(3)+"|"+uid(2),"0","t|100.00","1","t|t","2","0","0","1","t|t","f|100.00","merge,split"])

    def test_distinct_identifiers_and_uncited_names_never_merge(self):
        result=psql(f"""BEGIN; {observe(2,851,'FX-42')}{observe(3,852,'FX-43')}
            SELECT count(*) FROM core.entity_match_candidate; ROLLBACK;""",self.db)
        self.assertEqual(result.stdout.strip().splitlines()[-1],"0")
        with self.assertRaisesRegex(RuntimeError,"two independently cited"):
            psql("""BEGIN; INSERT INTO core.entity_match_candidate(dataset,left_attribute,right_attribute,left_entity,right_entity,namespace,identifier)
                SELECT a.dataset,a.id,b.id,a.entity_id,b.entity_id,'Name','Organization' FROM core.entity_attribute a,core.entity_attribute b
                WHERE a.attribute='name' AND b.attribute='name' AND a.entity_id<b.entity_id LIMIT 1; ROLLBACK""",self.db)

    def test_sparse_chain_continues_through_a_current_redirect(self):
        with writer(self.db) as connection:
            connection.execute("""
                INSERT INTO core.entity(dataset,id,name,kind,publishable)
                VALUES ('synthetic',%s,'Fictional current register','organization',true),
                       ('synthetic',%s,'Fictional earlier register','organization',true)
            """, (uid(11860), uid(11861)))
            connection.execute(observe(11860, 851, "FX-42", "Fictional current register")
                               + observe(11861, 852, "FX-42", "Fictional earlier register"))
            for key in range(760, 768):
                write_filing(connection, key, 1, Line(1, 4, "JPY", 90000, "accepted"))
            incoming = write_filing(connection, 768, 1, Line(1, 11861, "JPY", 500, "accepted"))
            outgoing = write_filing(connection, 769, 1, Line(11860, 4, "JPY", 1000, "accepted"))

            def chains():
                connection.execute("SET LOCAL ROLE em_demo_reader")
                rows = connection.execute("""SELECT incoming::text,outgoing::text
                    FROM api.public_entry_live_chain() WHERE currency='JPY'""").fetchall()
                connection.execute("RESET ROLE")
                return rows

            self.assertEqual(chains(), [])
            connection.execute(decide("merge", survivor=11860))
            self.assertEqual(chains(), [(incoming, outgoing)])
            connection.execute(decide("split", survivor=11860))
            self.assertEqual(chains(), [])
            connection.rollback()
