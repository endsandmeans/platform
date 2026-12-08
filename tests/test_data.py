import csv
import hashlib
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch
from uuid import UUID, uuid4
import zipfile

from ingestion.import_records import MANIFEST, ingest
from ingestion import source_terms
from tests.test_idempotency import ingestion_state
from tests.terms_fixture import install
from scripts.db import ROOT, compose_connection, load_demo, migrate, psql, start


def uid(number):
    return str(UUID(int=number))


class DataLayer(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        start()
        cls.db = "em_test_" + uuid4().hex
        psql("CREATE DATABASE " + cls.db, "postgres")
        cls.addClassCleanup(psql, "DROP DATABASE " + cls.db, "postgres")
        migrate(cls.db)
        load_demo(cls.db)

    def query(self, sql, role="em_demo_reader"):
        return psql(f"SET SESSION AUTHORIZATION {role};\n{sql}", self.db).stdout.strip()

    def test_source_terms_block_real_ingestion_and_survive_refresh(self):
        # These tests never approve a real-source policy. The live terms page is not fetched.
        for key in ("missing",):
            with self.assertRaisesRegex(RuntimeError,"awaiting required review"):
                source_terms.require(key,self.db)
        for key in ("fec","irs"):
            source_terms.require(key,self.db,limit=30)
            for limit,local in [(31,True),(30,False)]:
                with self.assertRaisesRegex(RuntimeError,"awaiting required review"):
                    source_terms.require(key,self.db,limit=limit,local_sample=local)
        with self.assertRaisesRegex(ValueError,"terms changed"):
            source_terms.check("fec",self.db,fetcher=lambda url:b"Changed terms fixture")
        source_terms.mirror(self.db)
        self.assertEqual(psql("SELECT flagged,policy->>'review_level' FROM core.source_terms WHERE terms_key='fec'",self.db).stdout.strip(),"t|prepared")
        self.assertEqual(self.query("SELECT count(*) FILTER(WHERE export_allowed),count(*) FILTER(WHERE NOT export_allowed) FROM api.source WHERE publisher<>'Fictional contest register'"),"15|1")
        self.assertEqual(self.query("SELECT count(*),bool_and(export_allowed) FROM api.source WHERE publisher='Fictional contest register'"),"8|t")
        self.assertEqual(self.query("SELECT source_key FROM api.source WHERE NOT export_allowed"),"Appointment Filing 1")
        self.assertEqual(self.query("SELECT count(*) FROM api.source WHERE source_key='Restricted Filing 1'"),"0")

    def test_compose_writer_uses_published_loopback_port(self):
        port = {"target":5432, "published":"54327", "host_ip":"127.0.0.1"}
        service = {"ports":[port], "environment":{"POSTGRES_PASSWORD":"fictional-local-password"}}
        with patch("scripts.db.subprocess.run") as config:
            self.addCleanup(compose_connection.cache_clear)
            compose_connection.cache_clear()
            config.return_value.stdout = json.dumps({"services":{"db":service}})
            self.assertEqual(compose_connection(),{"user":"postgres","host":"127.0.0.1","port":"54327","password":"fictional-local-password"})
            compose_connection.cache_clear()
            port["host_ip"] = "0.0.0.0"
            config.return_value.stdout = json.dumps({"services":{"db":service}})
            with self.assertRaisesRegex(RuntimeError,"loopback"):
                compose_connection()

    def test_migration_preserves_an_independent_synthetic_corpus(self):
        db = "em_test_" + uuid4().hex
        psql("CREATE DATABASE " + db, "postgres")
        self.addCleanup(psql, "DROP DATABASE " + db, "postgres")
        migrate(db)
        psql("""INSERT INTO core.entity(dataset,id,kind,name,publishable)
                VALUES ('synthetic',gen_random_uuid(),'organization','Fictional corpus subject',true)""", db)
        migrate(db)
        result = psql("""SELECT (SELECT count(*) FROM core.entity),
                                (SELECT count(*) FROM core.source_record),
                                (SELECT count(*) FROM core.assertion)""", db)
        self.assertEqual(result.stdout.strip(), "1|0|0")

    def test_failed_migration_batch_rolls_back_ddl_and_ledger(self):
        db = "em_test_" + uuid4().hex
        psql("CREATE DATABASE " + db, "postgres")
        try:
            with tempfile.TemporaryDirectory(dir=ROOT / ".scratch") as directory:
                root = Path(directory)
                migrations = root / "migrations"
                migrations.mkdir()
                (migrations / "001_create.sql").write_text("CREATE TABLE batch_marker(id int);")
                (migrations / "002_fail.sql").write_text("SELECT 1/0;")
                with patch("scripts.db.ROOT",root), self.assertRaisesRegex(RuntimeError,"division by zero"):
                    migrate(db)
                self.assertEqual(psql("SELECT to_regclass('batch_marker') IS NULL, to_regclass('em_meta.migration') IS NULL",db).stdout.strip(),"t|t")
        finally:
            psql("DROP DATABASE " + db,"postgres")

    def test_migrations_repeat_and_reject_drift(self):
        migrate(self.db)
        count = psql("SELECT count(*) FROM em_meta.migration", self.db).stdout.strip()
        self.assertEqual(int(count),len(list((ROOT/"migrations").glob("*.sql"))))
        psql("UPDATE em_meta.migration SET sha256='altered' WHERE name='001_foundation.sql'", self.db)
        try:
            with self.assertRaisesRegex(RuntimeError,"Checksum mismatch"):
                migrate(self.db)
        finally:
            digest=hashlib.sha256((ROOT/"migrations/001_foundation.sql").read_bytes()).hexdigest()
            psql(f"UPDATE em_meta.migration SET sha256='{digest}' WHERE name='001_foundation.sql'",self.db)

    def test_network_ranking_and_arbitrary_boundary(self):
        self.assertEqual(self.query(f"SELECT count(*) FROM api.anchor_metric_records(NULL,NULL,NULL,NULL,NULL,'documented_transfers') WHERE anchor_id='{uid(2)}'"),"3")
        self.assertEqual(self.query(f"SELECT count(*) FROM api.anchor_metric_records(NULL,NULL,NULL,NULL,NULL,'documented_links') WHERE anchor_id='{uid(2)}'"),"6")
        self.assertEqual(self.query(f"SELECT * FROM api.boundary_totals(ARRAY['{uid(2)}'::uuid,'{uid(2)}'::uuid])"),"USD|205.25|105.25||100.00|0|3")
        self.assertEqual(self.query(f"SELECT * FROM api.boundary_totals(ARRAY['{uid(2)}'::uuid,'{uid(3)}'::uuid])"),
                         self.query(f"SELECT * FROM api.campaign_totals('{uid(5)}')"))
        self.assertEqual(self.query(f"SELECT count(*) FROM api.boundary_totals(ARRAY['{uid(2)}'::uuid],NULL,'2026-01-01')"),"0")
        self.assertEqual(self.query(f"SELECT count(*) FROM api.campaign_declaration WHERE entity_id='{uid(5)}'"),"1")
        probe=psql(f"""BEGIN; INSERT INTO core.entity(dataset,id,kind,name,publishable)
              VALUES('synthetic','{uid(399)}','campaign','Undeclared fixture',true);
            SET LOCAL ROLE em_demo_reader; SELECT count(*) FROM api.entity WHERE id='{uid(399)}'; ROLLBACK;""",self.db)
        self.assertEqual(probe.stdout.strip(),"0")

    def test_attribute_history_and_unchanged_source_replay(self):
        entity=uid(2)
        before=self.query(f"SELECT id FROM api.entity_attribute WHERE entity_id='{entity}' AND attribute='name' ORDER BY revision")
        load_demo(self.db)
        self.assertEqual(self.query(f"SELECT id FROM api.entity_attribute WHERE entity_id='{entity}' AND attribute='name' ORDER BY revision"),before)
        self.assertEqual(self.query(f"SELECT value,is_current FROM api.entity_attribute WHERE entity_id='{entity}' AND attribute='name' ORDER BY revision"),
                         "Organization 11|f\nOrganization 1|t")
        self.assertEqual(self.query("SELECT count(*) FROM api.entity e WHERE NOT EXISTS(SELECT FROM api.entity_attribute a WHERE a.id=e.name_attribute_id AND a.source_id=e.name_source_id AND a.value=e.name AND a.is_current)"),"0")
        with self.assertRaisesRegex(RuntimeError,"Append a new version"):
            psql(f"UPDATE core.entity SET name='Replacement' WHERE id='{entity}'",self.db)
        with self.assertRaisesRegex(RuntimeError,"requires a primary source"):
            psql(f"SELECT core.record_entity_attribute('synthetic','{entity}','name','','A report','{uid(110)}','Bulletin',2,'documented','accept')",self.db)
        self.assertEqual(psql(f"""BEGIN;
            SELECT core.record_entity_attribute('synthetic','{entity}','name','','Reported label','{uid(110)}','Bulletin',2,'reported','accept') IS NOT NULL;
            SET LOCAL ROLE em_demo_reader;
            SELECT name,name_classification FROM api.entity WHERE id='{entity}'; ROLLBACK""",self.db).stdout.strip(),"t\nReported label|reported")
        # An unreviewed successor removes the identity and its published declaration; no older revision returns.
        self.assertEqual(psql(f"""BEGIN;
            SELECT core.record_entity_attribute('synthetic','{uid(5)}','name','','Held revision','{uid(113)}','withheld test field',999999,'unknown','hold') IS NOT NULL;
            SET LOCAL ROLE em_demo_reader;
            SELECT count(*) FROM api.entity WHERE id='{uid(5)}';
            SELECT count(*) FROM api.campaign_declaration WHERE entity_id='{uid(5)}';
            SELECT count(*) FROM api.relationship WHERE object='{uid(5)}'; ROLLBACK""",self.db).stdout.strip(),"t\n0\n0\n0")

    def test_financial_boundary_and_currency(self):
        self.assertEqual(self.query(f"SELECT * FROM api.campaign_totals('{uid(5)}')"),
            "EUR|19.99|19.99|||0|1\nUSD|205.25|100.00|105.25||0|3")
        self.assertEqual(self.query(f"SELECT unknown_amounts FROM api.campaign_totals('{uid(6)}') WHERE currency='USD'"),"1")
        self.assertEqual(self.query("SELECT amount IS NULL FROM api.transfer WHERE transaction_key='G4'"),"t")

    def test_direct_transfer_boundary_currency_unknown_and_self(self):
        def totals(entity):
            return self.query(f"""SELECT direction,currency,count(*),sum(amount),count(*) FILTER(WHERE amount IS NULL)
              FROM api.entity_transfer_basis('{uid(entity)}') GROUP BY direction,currency ORDER BY direction,currency""")
        self.assertEqual(totals(2), "incoming|USD|2|105.25|0\noutgoing|USD|1|100.00|0")
        self.assertEqual(totals(3), "incoming|EUR|1|19.99|0\nincoming|USD|1|100.00|0\noutgoing|USD|1|5.25|0")
        self.assertEqual(totals(4), "incoming|USD|1||1")
        self.assertEqual(self.query(f"SELECT count(*) FROM api.entity_transfer_basis('{uid(2)}')","em_reader"),"0")
        # Transaction-local changes independently exercise a signed self-transfer and a challenge.
        result=psql(f"""BEGIN;
          INSERT INTO core.assertion SELECT (jsonb_populate_record(NULL::core.assertion,to_jsonb(a)||
            jsonb_build_object('id','{uid(299)}','claim_key','{uid(299)}','object',a.subject))).*
            FROM core.assertion a WHERE a.id='{uid(203)}';
          DO $$ BEGIN PERFORM core.record_review('synthetic','{uid(299)}',NULL,'accept','synthetic-fixture',1); END $$;
          INSERT INTO core.transfer SELECT dataset,'{uid(299)}',namespace,'self-correction',1,-2.50,currency,category,booked_on
            FROM core.transfer WHERE assertion_id='{uid(203)}';
          INSERT INTO core.citation VALUES('synthetic','{uid(203)}','{uid(103)}','challenges','Test challenge');
          SET LOCAL ROLE em_demo_reader;
          SELECT direction,amount FROM api.entity_transfer_basis('{uid(2)}')
            WHERE assertion_id IN ('{uid(203)}','{uid(299)}');
          ROLLBACK;""",self.db)
        self.assertEqual(result.stdout.strip(),"self|-2.50")

    def test_no_inferred_control_or_automatic_merges(self):
        self.assertEqual(self.query("SELECT count(*) FROM api.relationship WHERE predicate IN ('coordinates_with','controls')"),"0")
        self.assertEqual(self.query("SELECT count(*) FROM api.entity WHERE name IN ('Organization 1','Organization 10')"),"2")
        self.assertEqual(self.query(f"SELECT kind FROM api.entity WHERE id='{uid(8)}'"),"cluster")
        self.assertEqual(self.query(f"SELECT count(*) FROM api.relationship WHERE predicate='member_of' AND object='{uid(8)}'"),"0")

    def test_geographic_references_boundaries_and_legacy_filters(self):
        version="00000000-0000-0000-0004-000000000002"
        place="00000000-0000-0000-0002-000000000002"
        self.assertEqual(self.query(f"SELECT p.code,r.code FROM api.geographic_reference p JOIN api.geographic_reference r ON r.place_id=p.parent_id WHERE p.version_id='{version}'"),"FC-N|FC")
        for selector in [place,"Fictional North"]:
            self.assertEqual(self.query(f"SELECT id FROM api.list_relationships('funds',NULL,NULL,'{selector}','funding_origin')"),uid(202))
        self.assertEqual(self.query("SELECT count(*) FROM api.geographic_reference","em_reader"),"0")
        for sql,reason in [
            (f"UPDATE core.geographic_version SET valid_to='2000-01-01' WHERE id='{version}'","exclude an existing"),
            (f"UPDATE core.geographic_version SET partial_to='2024-Q4' WHERE id='{version}'","exclude an existing"),
            (f"INSERT INTO core.geographic_version SELECT (jsonb_populate_record(NULL::core.geographic_version,to_jsonb(v)||jsonb_build_object('id','{uid(861)}','valid_from','2026-01-01'))).* FROM core.geographic_version v WHERE id='{version}'","overlap"),
        ]:
            with self.assertRaisesRegex(RuntimeError,reason):
                psql(sql,self.db)
        self.assertEqual(psql(f"""BEGIN;
           UPDATE core.geographic_version SET valid_to='2025-12-31' WHERE id='{version}';
           INSERT INTO core.geographic_version SELECT (jsonb_populate_record(NULL::core.geographic_version,
             to_jsonb(v)||jsonb_build_object('id','{uid(861)}','name','Fictional Northern District','valid_from','2026-01-01','valid_to',NULL))).*
             FROM core.geographic_version v WHERE id='{version}';
           SET LOCAL ROLE em_demo_reader;
           SELECT count(DISTINCT version_id),count(DISTINCT place_id) FROM api.geographic_reference WHERE place_id='{place}';
           SELECT place FROM api.place WHERE role='funding_origin' AND assertion_id='{uid(202)}'; ROLLBACK""",self.db).stdout.strip(),"2|1\nFictional North")

    def test_filters_distinguish_geographic_roles_dates_and_categories(self):
        for role,claim in [("funding_origin",202),("activity",203)]:
            self.assertEqual(self.query(f"SELECT id FROM api.list_relationships('funds','2025-04-01','2025-04-01','Fictional North','{role}')"),uid(claim))
        self.assertEqual(self.query("SELECT count(*) FROM api.list_relationships('funds','2026-01-01')"),"0")

    def test_current_amendment_and_inspectable_history(self):
        self.assertEqual(self.query("SELECT version FROM api.source WHERE source_key='Transfer Ledger 1' ORDER BY version"),"1\n2")
        self.assertEqual(self.query("SELECT amount FROM api.transfer WHERE transaction_key='G1'"),"100.00")
        with self.assertRaisesRegex(RuntimeError,"Append a new version"):
            psql(f"UPDATE core.source_record SET filed_on=current_date WHERE id='{uid(101)}'",self.db)

    def test_inspectable_evidence_and_missing_citation_rejected(self):
        self.assertEqual(self.query(f"SELECT stance FROM api.evidence WHERE assertion_id='{uid(213)}' ORDER BY stance"),"basis\nchallenges")
        self.assertEqual(self.query("SELECT count(*) FROM api.relationship r LEFT JOIN api.source s ON s.id=r.source_id WHERE s.id IS NULL OR r.locator=''"),"0")
        # Clone a valid normalized assertion, changing only the citation and identity.
        with self.assertRaisesRegex(RuntimeError,"primary source|foreign key"):
            psql(f"""INSERT INTO core.assertion SELECT (jsonb_populate_record(NULL::core.assertion,
              to_jsonb(a)||jsonb_build_object('id',gen_random_uuid(),'claim_key',gen_random_uuid(),'source_id',gen_random_uuid()))).*
              FROM core.assertion a WHERE a.id='{uid(202)}'""", self.db)

    def test_permissions_private_records_and_dataset_boundary(self):
        self.assertEqual(self.query("SELECT count(*) FROM api.entity WHERE dataset='synthetic'","em_reader"),"0")
        self.assertEqual(self.query("SELECT count(*) FROM api.source WHERE source_key='Restricted Filing 1'"),"0")
        self.assertEqual(self.query(f"SELECT count(*) FROM api.relationship WHERE id='{uid(214)}'"),"0")
        for role in ("em_reader","em_demo_reader"):
            for stmt in ("SELECT original FROM core.source_record","DELETE FROM api.entity"):
                with self.assertRaisesRegex(RuntimeError,"permission denied|cannot delete"):
                    self.query(stmt,role)

    def test_walk_is_bounded_and_cycle_safe(self):
        self.assertEqual(self.query(f"""SELECT bool_and(cardinality(entity_path)=
          (SELECT count(DISTINCT x) FROM unnest(entity_path) x)),max(cardinality(edge_path))<=3,
          bool_or(cardinality(edge_path)>=2) FROM api.walk('{uid(1)}',100)"""),"t|t|t")

    def test_partial_booking_filters_and_calendar_precision(self):
        sql = f"""
        BEGIN;
        INSERT INTO core.assertion SELECT (jsonb_populate_record(NULL::core.assertion,
            to_jsonb(a)||jsonb_build_object('id','{uid(840)}','claim_key','{uid(840)}',
            'effective_from',NULL,'effective_to',NULL))).* FROM core.assertion a WHERE id='{uid(203)}';
        DO $$ BEGIN PERFORM core.record_review('synthetic','{uid(840)}',NULL,'accept','synthetic-fixture',1); END $$;
        INSERT INTO core.transfer(dataset,assertion_id,namespace,transaction_key,version,amount,currency,category,booked_period)
            VALUES('synthetic','{uid(840)}','fixture','quarter-only',1,55,'USD','grant','2031-Q2');
        SET LOCAL ROLE em_demo_reader;
        SELECT booked_on,booking_period,booking_period_precision FROM api.transfer WHERE assertion_id='{uid(840)}';
        SELECT count(*) FROM api.list_relationships('funds','2031-06-30','2031-06-30');
        SELECT count(*) FROM api.list_relationships('funds','2031-07-01',NULL);
        SELECT count(*) FROM api.anchor_metric_records(NULL,'2031-04-01','2031-04-01',NULL,NULL,'documented_transfers');
        SELECT gross_known,transaction_count FROM api.boundary_totals(ARRAY['{uid(2)}'::uuid],NULL,'2031-05-05','2031-05-05');
        SELECT count(*) FROM api.boundary_transfer_basis(ARRAY['{uid(2)}'::uuid],NULL,'2031-06-30','2031-04-01');
        SELECT api.period_precision('2024-02-29'),api.period_precision('2023-02-29'),
            api.period_end('2024-02'),api.period_end('2024-Q4'),api.period_end('2024');
        SELECT api.matches_period(NULL,NULL,NULL,NULL),api.matches_period(NULL,NULL,'2031-01-01',NULL);
        ROLLBACK;"""
        self.assertEqual(psql(sql,self.db).stdout.strip().splitlines(), [
            "|2031-Q2|quarter", "1", "0", "2", "55|1", "0",
            "day|unknown|2024-02-29|2024-12-31|2024-12-31", "t|f",
        ])
        with self.assertRaisesRegex(RuntimeError,"source_period"):
            psql("SELECT '2025-02-30'::core.source_period",self.db)

    def test_review_history_controls_every_claim_kind_and_survives_replay(self):
        # A held current revision cannot fall back to an earlier accepted revision.
        result=psql(f"""BEGIN;
          DO $$ BEGIN
            PERFORM core.record_review('synthetic','{uid(202)}',NULL,'hold',NULL,NULL,'Fixture examiner','Check the amendment');
            PERFORM core.record_review('synthetic',NULL,NULL,'hold',NULL,NULL,'Fixture examiner','Check the quotation',
                  '{uid(106)}','objective','objective_entries[0]');
            PERFORM core.record_review('synthetic',NULL,NULL,'reject',NULL,NULL,'Fixture examiner','Check the issuing notice',
                  '{uid(109)}','event','official_events[0]');
            PERFORM core.record_review('synthetic',NULL,NULL,'hold',NULL,NULL,'Fixture examiner','Check the attributed words',
                  '{uid(110)}','beneficiary','beneficiary_statements[0]');
          END $$;
          SET LOCAL ROLE em_demo_reader;
          SELECT count(*) FROM api.relationship WHERE claim_key='{uid(201)}';
          SELECT count(*) FROM api.transfer WHERE transaction_key='G1';
          SELECT count(*) FROM api.stated_objective WHERE form='quotation';
          SELECT count(DISTINCT ordinal) FROM api.recorded_outcome WHERE source_id='{uid(109)}';
          SELECT count(*) FROM api.beneficiary_statement;
          RESET ROLE;
          DO $$ BEGIN PERFORM core.record_review('synthetic','{uid(202)}',NULL,'accept',NULL,NULL,'Fixture examiner','Amendment confirmed'); END $$;
          SELECT string_agg(decision,',' ORDER BY id) FROM core.claim_review WHERE assertion_id='{uid(202)}';
          SET LOCAL ROLE em_demo_reader;
          SELECT amount FROM api.transfer WHERE transaction_key='G1';
          ROLLBACK;""",self.db).stdout.strip()
        self.assertEqual(result.splitlines(),["0","0","0","1","0","accept,hold,accept","100.00"])
        before=psql("SELECT count(*) FROM core.claim_review",self.db).stdout
        load_demo(self.db)
        self.assertEqual(psql("SELECT count(*) FROM core.claim_review",self.db).stdout,before)
        with self.assertRaisesRegex(RuntimeError,"Append a new version"):
            psql(f"UPDATE core.claim_review SET decision='hold' WHERE assertion_id='{uid(202)}'",self.db)
        with self.assertRaisesRegex(RuntimeError,"permission denied"):
            self.query("SELECT * FROM core.claim_review")

    def test_claim_without_decision_is_held_and_attribute_revocation_reaches_edges(self):
        result=psql(f"""BEGIN;
          INSERT INTO core.assertion SELECT (jsonb_populate_record(NULL::core.assertion,to_jsonb(a)||
            jsonb_build_object('id','{uid(841)}','claim_key','{uid(841)}'))).* FROM core.assertion a WHERE a.id='{uid(205)}';
          DO $$ DECLARE current_name uuid; BEGIN
            SELECT id INTO STRICT current_name FROM core.ranked_attributes WHERE entity_id='{uid(2)}' AND attribute='name' AND position=1;
            PERFORM core.record_review('synthetic',NULL,current_name,'hold',NULL,NULL,'Fixture examiner','Check the name field');
          END $$;
          SET LOCAL ROLE em_demo_reader;
          SELECT count(*) FROM api.relationship WHERE id='{uid(841)}';
          SELECT count(*) FROM api.entity WHERE id='{uid(2)}';
          SELECT count(*) FROM api.relationship WHERE subject='{uid(2)}' OR object='{uid(2)}';
          ROLLBACK;""",self.db).stdout.strip()
        self.assertEqual(result.splitlines(),["0","0","0"])

    def test_public_chain_registry_preserves_its_own_version(self):
        registry = json.loads((ROOT / "apps/web/ui/claim-templates.json").read_text())
        expected = registry.pop("public_chain_v1")
        stored = psql("SELECT contents FROM core.public_chain_template WHERE version=1", self.db)
        self.assertEqual(json.loads(stored.stdout), expected)
        self.assertEqual(json.loads(self.query("SELECT contents FROM api.claim_templates")), registry)
        with self.assertRaisesRegex(RuntimeError, "Append a new version"):
            psql("UPDATE core.public_chain_template SET contents='{}' WHERE version=1", self.db)

    def test_statement_templates_preserve_literals_and_refuse_handwritten_prose(self):
        self.assertEqual(self.query("SELECT api.render_tokens(jsonb_build_array('$value'),jsonb_build_object('value','$subject'))"), "$subject")
        # Validate slots even on supported relationship/attribute types absent from current fixtures.
        for group,fields in [("relationship",["publisher","classification","subject","object","financial_detail"]),
                             ("attribute",["value"]),("entry",["quotation","code","label","description","declaration"]),
                             ("detail",["dataset_qualifier","category","amount","currency"])]:
            slots=",".join("'"+field+"','fixture'" for field in fields)
            self.assertEqual(self.query(f"SELECT bool_and(api.render_tokens(rule.value,jsonb_build_object({slots})) IS NOT NULL) FROM api.claim_templates CROSS JOIN LATERAL jsonb_each(contents->'{group}') rule"),"t")
        rendered=self.query(f"SELECT statement FROM api.relationship WHERE id='{uid(202)}'")
        self.assertIn("Fictional research grant",rendered)
        self.assertIn("100.00 USD",rendered)
        parts=json.loads(self.query(f"SELECT statement_parts FROM api.relationship WHERE id='{uid(202)}'"))
        self.assertIn({"decimal": "100.00"}, parts)
        self.assertEqual("".join(p if isinstance(p,str) else p["decimal"] for p in parts),rendered)
        self.assertEqual(self.query(f"SELECT count(*) FROM api.entity_attribute WHERE statement IS NULL OR statement_version<>1"),"0")
        with self.assertRaisesRegex(RuntimeError,"structured_claim_only"):
            psql(f"""INSERT INTO core.assertion SELECT (jsonb_populate_record(NULL::core.assertion,to_jsonb(a)||
                jsonb_build_object('id','{uid(847)}','claim_key','{uid(847)}','historical_statement','Unregistered claim wording'))).*
                FROM core.assertion a WHERE a.id='{uid(203)}'""",self.db)
        with self.assertRaisesRegex(RuntimeError,"without a new registry version"):
            psql("SELECT core.install_claim_templates(jsonb_set(contents,'{attribute,name,0}',to_jsonb('Changed label'::text))) FROM api.claim_templates",self.db)
        with self.assertRaisesRegex(RuntimeError,"Incomplete claim template registry"):
            psql("SELECT core.install_claim_templates(contents#-'{relationship,funds}') FROM api.claim_templates",self.db)

    def test_fixtures_idempotent(self):
        before=self.query("SELECT count(*) FROM api.transfer")
        load_demo(self.db)
        self.assertEqual(self.query("SELECT count(*) FROM api.transfer"),before)

    def test_staged_register_quotes_and_rolls_back_every_table(self):
        with tempfile.TemporaryDirectory(dir=ROOT / ".scratch") as directory:
            path = Path(directory) / "index.csv"
            name = 'Volume fixture, "quoted"\n\\.\nsecond line'
            with path.open("w", newline="") as stream:
                writer = csv.writer(stream)
                writer.writerow(["OBJECT_ID","EIN","TAXPAYER_NAME","RETURN_TYPE","TAX_PERIOD","SUB_DATE"])
                writer.writerow(["9876","000009876",name,"990","202312","2024"])
            db = "em_test_" + uuid4().hex
            psql("CREATE DATABASE " + db,"postgres")
            try:
                migrate(db)
                policy = install(db,"irs")
                digest = hashlib.sha256(path.read_bytes()).hexdigest()
                with patch.dict(MANIFEST["irs"], terms_key=policy, sha256=digest):
                    with patch.dict(MANIFEST["irs"], filing_jurisdiction_version=str(uuid4())):
                        with self.assertRaisesRegex(RuntimeError,"foreign key"):
                            ingest("irs",path,db)
                    self.assertEqual(psql("SELECT count(*) FROM core.source_record WHERE source_key='9876'",db).stdout.strip(),"0")
                    self.assertEqual(psql("SELECT count(*) FROM core.external_id WHERE identifier='000009876'",db).stdout.strip(),"0")
                    with patch("ingestion.import_records.normalized", return_value=[]):
                        with self.assertRaisesRegex(ValueError,"unreconciled.*sample_records"):
                            ingest("irs",path,db)
                    self.assertEqual(psql("SET SESSION AUTHORIZATION em_local_samples_reader; SELECT reconciliation_status FROM api.coverage",db).stdout.strip(),"unreconciled")
                    self.assertEqual(ingest("irs",path,db),(1,1))
                    releases = "SET ROLE em_local_samples_reader; SELECT fact_key,first_published_at FROM api.fact_clock WHERE source_id IN (SELECT id FROM api.source WHERE source_key='9876') ORDER BY fact_key"
                    original_clocks = psql(releases,db).stdout.strip()
                    self.assertTrue(any(row.startswith("source|") for row in original_clocks.splitlines()))
                    self.assertTrue(all(row.split("|")[-1] for row in original_clocks.splitlines()))
                    self.assertEqual(ingest("irs",path,db),(1,1))
                    self.assertEqual(psql(releases,db).stdout.strip(),original_clocks)
                    self.assertEqual(psql("SET SESSION AUTHORIZATION em_local_samples_reader; SELECT selected_count,reconciliation_status FROM api.coverage",db).stdout.strip(),"1|matched")
                    result = psql("SELECT original->>'TAXPAYER_NAME' FROM core.source_record WHERE source_key='9876'",db)
                    self.assertEqual(result.stdout.rstrip("\n"),name)
            finally:
                psql("DROP DATABASE " + db,"postgres")

    def test_connectors_repeat_preserve_versions_and_reject_drift(self):
        # Generated local source snapshots exercise real parsers and persistence.
        # Public-record test rows exist only inside the disposable test database.
        with tempfile.TemporaryDirectory(dir=ROOT/".scratch") as directory:
            for source in MANIFEST:
                path=Path(directory)/source
                for version in (1,2):
                    name=f"Fictional Yevvoro {version}"
                    if source=="fec":
                        line=["C00000001",name,"","Private fixture contact"]+[""]*11
                        with zipfile.ZipFile(path,"w") as z:
                            z.writestr("cm.txt","|".join(line))
                    else:
                        with path.open("w") as f:
                            writer=csv.writer(f)
                            writer.writerow(["OBJECT_ID","EIN","TAXPAYER_NAME","RETURN_TYPE","TAX_PERIOD","SUB_DATE"])
                            writer.writerow(["1","000000001",name,"990","202312","2024"])
                    with patch.dict(MANIFEST[source],terms_key=install(self.db,source),sha256=hashlib.sha256(path.read_bytes()).hexdigest()):
                        self.assertEqual(ingest(source,path,self.db),(1,1))
                        previous = ingestion_state(self.db)
                        self.assertEqual(ingest(source,path,self.db),(1,1))
                        self.assertEqual(ingestion_state(self.db), previous)
                with patch.dict(MANIFEST[source],terms_key=install(self.db,source)), self.assertRaisesRegex(ValueError,"checksum"):
                    ingest(source,path,self.db)
                publisher=MANIFEST[source]["publisher"]
                self.assertEqual(self.query(f"SELECT version FROM api.source WHERE publisher='{publisher}' ORDER BY version","em_local_samples_reader"),"1\n2")
                self.assertEqual(self.query(f"SELECT count(*) FROM api.relationship r JOIN api.source s ON s.id=r.source_id WHERE s.publisher='{publisher}'","em_local_samples_reader"),"1")
            self.assertEqual(self.query("SELECT DISTINCT filing_period,filing_period_precision,reporting_end,reporting_end_precision,reporting_start_precision,fiscal_year,calendar_year FROM api.source WHERE publisher='Internal Revenue Service'", "em_local_samples_reader"),
                             "2024|year|2023-12|month|unknown||")
            self.assertEqual(self.query("SELECT count(*) FROM api.list_relationships('identified_in_filing','2024-12-31','2024-12-31')","em_local_samples_reader"), "1")
            self.assertEqual(self.query("SELECT count(*) FROM api.entity WHERE name='Fictional Yevvoro 2'","em_local_samples_reader"),"2")
            self.assertEqual(self.query("SELECT count(*) FROM api.alias WHERE name='Fictional Yevvoro 1'","em_local_samples_reader"),"2")
            self.assertEqual(self.query("SELECT namespace,identifier FROM api.entity_identifier ORDER BY namespace","em_local_samples_reader"),
                             "FEC committee ID|C00000001\nIRS EIN|000000001")
            self.assertEqual(self.query("SELECT DISTINCT dataset FROM api.entity_identifier"),"synthetic")
            self.assertEqual(self.query("SELECT count(*) FROM api.entity_identifier WHERE identifier IN ('C00000001','000000001')"),"0")
            entity=self.query("SELECT entity_id FROM api.entity_identifier WHERE namespace='IRS EIN'","em_local_samples_reader")
            result=psql(f"""BEGIN;
              INSERT INTO core.suppression_event(dataset,kind,target_id,action,reason,explanation,decided_by,show_notice)
                VALUES('public_record','entity','{entity}','suppress','privacy','Fixture privacy review','Fixture editor',true);
              SET LOCAL ROLE em_local_samples_reader;
              SELECT count(*) FROM api.entity_identifier WHERE namespace='IRS EIN';
              SELECT count(*) FROM api.filing_field WHERE field='TAXPAYER_NAME';
              SELECT count(*) FROM api.source WHERE publisher='Internal Revenue Service';
              SELECT count(*) FROM api.entity_identifier WHERE namespace='FEC committee ID';
              SET LOCAL ROLE em_reader;
              SELECT count(*) FROM api.suppression_notice;
              ROLLBACK;""",self.db).stdout.strip()
            self.assertEqual(result.splitlines(),["0","0","0","1","0"])
            # A value in the normalized table without its own published source must remain private.
            psql("INSERT INTO core.external_id SELECT dataset,namespace,'C99999999',entity_id FROM core.external_id WHERE namespace='FEC committee ID' LIMIT 1",self.db)
            self.assertEqual(self.query("SELECT count(*) FROM api.entity_identifier WHERE identifier='C99999999'","em_local_samples_reader"),"0")
            self.assertEqual(self.query("SELECT count(*) FROM api.coverage","em_local_samples_reader"),"4")
            for relation in ("entity","relationship","source","coverage","entity_identifier"):
                self.assertEqual(self.query("SELECT count(*) FROM api."+relation,"em_reader"),"0")
            self.assertEqual(self.query("SELECT count(*) FROM api.filing_field WHERE value LIKE '%Private fixture%'","em_local_samples_reader"),"0")
