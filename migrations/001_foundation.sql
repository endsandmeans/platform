-- Cluster-wide privilege groups may already exist in another project database.
SELECT pg_advisory_xact_lock(21873002);
DO $$
BEGIN
    IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'em_reader') THEN
        CREATE ROLE em_reader NOLOGIN;
    END IF;
    IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'em_demo_reader') THEN
        CREATE ROLE em_demo_reader NOLOGIN;
    END IF;
END $$;
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
CREATE SCHEMA core;
CREATE SCHEMA api;
REVOKE ALL ON SCHEMA core, api FROM PUBLIC;
ALTER DEFAULT PRIVILEGES REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC;

CREATE TYPE core.dataset AS ENUM ('public_record', 'synthetic');
CREATE TYPE core.claim_class AS ENUM ('documented','reported','inferred','unknown','disputed');
CREATE TABLE core.entity_type (name text PRIMARY KEY);
INSERT INTO core.entity_type VALUES ('organization'),('person'),('campaign'),('cluster'),
    ('activity'),('outcome'),('objective'),('event'),('policy'),('geography');
CREATE TABLE core.relationship_type (name text PRIMARY KEY);
INSERT INTO core.relationship_type VALUES ('funds'),('member_of'),('board_member_of'),
    ('contracts_with'),('coordinates_with'),('controls'),('pursues'),('participates_in');
CREATE TABLE core.entity (
    dataset core.dataset NOT NULL,
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    kind text NOT NULL REFERENCES core.entity_type,
    name text NOT NULL CHECK (btrim(name) <> ''),
    PRIMARY KEY (dataset,id)
);
CREATE TABLE core.external_id (
    dataset core.dataset NOT NULL,
    namespace text NOT NULL,
    identifier text NOT NULL,
    entity_id uuid NOT NULL,
    PRIMARY KEY (dataset,namespace,identifier),
    FOREIGN KEY (dataset,entity_id) REFERENCES core.entity
);
CREATE TABLE core.alias (
    dataset core.dataset NOT NULL, entity_id uuid NOT NULL, name text NOT NULL,
    PRIMARY KEY (dataset,entity_id,name),
    FOREIGN KEY (dataset,entity_id) REFERENCES core.entity
);

-- A source key identifies a filing across amendments. The original bytes or
-- parsed record are private; the publication surface carries reviewed metadata.
CREATE TABLE core.source_record (
    dataset core.dataset NOT NULL,
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    publisher text NOT NULL, source_key text NOT NULL, version integer NOT NULL CHECK (version > 0),
    original_url text NOT NULL, retrieved_at timestamptz NOT NULL,
    published_on date, filed_on date,
    license text NOT NULL, redistributable boolean NOT NULL DEFAULT false,
    source_kind text NOT NULL CHECK (source_kind IN ('primary','secondary','analysis')),
    original jsonb NOT NULL, checksum_sha256 text CHECK (checksum_sha256 ~ '^[a-f0-9]{64}$'),
    extraction text NOT NULL, transformation text NOT NULL,
    PRIMARY KEY (dataset,id), UNIQUE (dataset,publisher,source_key,version)
);
CREATE TABLE core.methodology (version text PRIMARY KEY, description text NOT NULL);
INSERT INTO core.methodology VALUES ('1','Reviewed, attributed claims with record-level citations.');
CREATE TABLE core.assertion (
    dataset core.dataset NOT NULL, id uuid NOT NULL DEFAULT gen_random_uuid(),
    claim_key uuid NOT NULL, revision integer NOT NULL CHECK (revision > 0),
    subject uuid NOT NULL, predicate text NOT NULL REFERENCES core.relationship_type, object uuid NOT NULL,
    classification core.claim_class NOT NULL, reviewed boolean NOT NULL DEFAULT false,
    statement text NOT NULL CHECK (btrim(statement) <> ''), attribution text NOT NULL,
    limitations text NOT NULL, effective_from date, effective_to date,
    methodology text NOT NULL REFERENCES core.methodology,
    source_id uuid NOT NULL, locator text NOT NULL CHECK (btrim(locator) <> ''),
    recorded_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (dataset,id), UNIQUE (dataset,claim_key,revision),
    FOREIGN KEY (dataset,subject) REFERENCES core.entity,
    FOREIGN KEY (dataset,object) REFERENCES core.entity,
    FOREIGN KEY (dataset,source_id) REFERENCES core.source_record,
    CHECK (effective_to >= effective_from)
);
CREATE INDEX assertion_from ON core.assertion(dataset,subject,predicate);
CREATE INDEX assertion_to ON core.assertion(dataset,object,predicate);
CREATE TABLE core.citation (
    dataset core.dataset NOT NULL, assertion_id uuid NOT NULL, source_id uuid NOT NULL,
    stance text NOT NULL CHECK (stance IN ('supports','challenges')), locator text NOT NULL,
    PRIMARY KEY (dataset,assertion_id,source_id,stance),
    FOREIGN KEY (dataset,assertion_id) REFERENCES core.assertion,
    FOREIGN KEY (dataset,source_id) REFERENCES core.source_record
);
CREATE TABLE core.transfer (
    dataset core.dataset NOT NULL, assertion_id uuid NOT NULL,
    namespace text NOT NULL, transaction_key text NOT NULL, version integer NOT NULL CHECK (version > 0),
    amount numeric CHECK (amount > '-Infinity'::numeric AND amount < 'Infinity'::numeric),
    currency text NOT NULL CHECK (currency ~ '^[A-Z]{3}$'),
    category text NOT NULL, booked_on date NOT NULL,
    PRIMARY KEY (dataset,namespace,transaction_key,version), UNIQUE (dataset,assertion_id),
    FOREIGN KEY (dataset,assertion_id) REFERENCES core.assertion
);
-- Geographic roles identify what a place means for this particular claim.
CREATE TABLE core.geography (
    dataset core.dataset NOT NULL, assertion_id uuid NOT NULL, place text NOT NULL,
    role text NOT NULL CHECK (role IN ('funding_origin','activity','registration','headquarters','target','beneficiary')),
    PRIMARY KEY (dataset,assertion_id,role,place),
    FOREIGN KEY (dataset,assertion_id) REFERENCES core.assertion
);
CREATE INDEX geography_place ON core.geography(dataset,place,role);

CREATE FUNCTION core.immutable() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    RAISE EXCEPTION 'Append a new version to preserve history';
END $$;
CREATE TRIGGER source_history BEFORE UPDATE OR DELETE ON core.source_record
    FOR EACH ROW EXECUTE FUNCTION core.immutable();
CREATE TRIGGER claim_history BEFORE UPDATE OR DELETE ON core.assertion
    FOR EACH ROW EXECUTE FUNCTION core.immutable();
CREATE TRIGGER transfer_history BEFORE UPDATE OR DELETE ON core.transfer
    FOR EACH ROW EXECUTE FUNCTION core.immutable();
CREATE TRIGGER citation_history BEFORE UPDATE OR DELETE ON core.citation
    FOR EACH ROW EXECUTE FUNCTION core.immutable();
