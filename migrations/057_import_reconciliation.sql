-- Keep source controls private. A reader sees comparison outcomes for admitted
-- receipts and warnings on assertions it may already open.
CREATE TABLE core.import_assessment (
    dataset core.dataset NOT NULL, id text NOT NULL, source text NOT NULL,
    archive_sha256 text NOT NULL, sample_rule text NOT NULL, edition text NOT NULL,
    assessed_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY(dataset,id), UNIQUE(dataset,id,source,archive_sha256,sample_rule),
    FOREIGN KEY(dataset,source,archive_sha256,sample_rule) REFERENCES core.import_run
);
CREATE TABLE core.import_control (
    dataset core.dataset NOT NULL, assessment_id text NOT NULL,
    control text NOT NULL CHECK (control IN ('archive_rows','sample_records','itemized_amount','filing_disbursements')),
    reference text NOT NULL, unit text NOT NULL CHECK (unit IN ('records','USD')),
    comparable boolean NOT NULL, expected numeric, observed numeric,
    status text GENERATED ALWAYS AS (CASE WHEN NOT comparable THEN 'not_comparable'
        WHEN expected IS NULL OR observed IS NULL THEN 'unavailable'
        WHEN expected=observed THEN 'matched' ELSE 'mismatch' END) STORED,
    PRIMARY KEY(dataset,assessment_id,control,reference),
    FOREIGN KEY(dataset,assessment_id) REFERENCES core.import_assessment
);
CREATE TABLE core.import_assessed_assertion (
    dataset core.dataset NOT NULL, assessment_id text NOT NULL, assertion_id uuid NOT NULL,
    PRIMARY KEY(dataset,assessment_id,assertion_id),
    FOREIGN KEY(dataset,assessment_id) REFERENCES core.import_assessment,
    FOREIGN KEY(dataset,assertion_id) REFERENCES core.assertion
);
CREATE INDEX import_assessed_assertion_record ON core.import_assessed_assertion(dataset,assertion_id);
ALTER TABLE core.import_run ADD COLUMN assessment_id text,
    ADD FOREIGN KEY(dataset,assessment_id,source,archive_sha256,sample_rule)
    REFERENCES core.import_assessment(dataset,id,source,archive_sha256,sample_rule);
CREATE TRIGGER assessment_history BEFORE UPDATE OR DELETE ON core.import_assessment FOR EACH ROW EXECUTE FUNCTION core.immutable();
CREATE TRIGGER import_control_history BEFORE UPDATE OR DELETE ON core.import_control FOR EACH ROW EXECUTE FUNCTION core.immutable();
CREATE TRIGGER assessed_assertion_history BEFORE UPDATE OR DELETE ON core.import_assessed_assertion FOR EACH ROW EXECUTE FUNCTION core.immutable();

CREATE FUNCTION core.store_import_assessment(d core.dataset, src text, archive text, rule text,
    edition text, comparisons jsonb, members uuid[]) RETURNS void LANGUAGE plpgsql AS $$
DECLARE batch text;
BEGIN
    IF jsonb_typeof(comparisons) IS DISTINCT FROM 'array' OR jsonb_array_length(comparisons)=0 THEN
        RAISE EXCEPTION 'Expected source control comparisons';
    END IF;
    SELECT coalesce(array_agg(DISTINCT id ORDER BY id),'{}') INTO members FROM unnest(members) id;
    SELECT jsonb_agg(c ORDER BY c->>'control' COLLATE "C",c->>'reference' COLLATE "C")
        INTO comparisons FROM jsonb_array_elements(comparisons) c;
    batch := core.document_content_digest(jsonb_build_array(1,d,src,archive,rule,edition,comparisons,members));
    INSERT INTO core.import_assessment(dataset,id,source,archive_sha256,sample_rule,edition)
        VALUES(d,batch,src,archive,rule,edition) ON CONFLICT DO NOTHING;
    IF FOUND THEN
        INSERT INTO core.import_control(dataset,assessment_id,control,reference,unit,comparable,expected,observed)
        SELECT d,batch,c.control,c.reference,c.unit,c.comparable,c.expected,c.observed
        FROM jsonb_to_recordset(comparisons) c(control text,reference text,unit text,comparable boolean,expected numeric,observed numeric);
        INSERT INTO core.import_assessed_assertion SELECT d,batch,id FROM unnest(members) id;
    END IF;
    UPDATE core.import_run SET assessment_id=batch
        WHERE (dataset,source,archive_sha256,sample_rule)=(d,src,archive,rule) AND assessment_id IS DISTINCT FROM batch;
END $$;

CREATE FUNCTION core.import_comparison(control text, reference text, unit text,
    expected numeric, observed numeric, comparable boolean DEFAULT true) RETURNS jsonb
LANGUAGE sql IMMUTABLE AS $$
    SELECT jsonb_build_object('control',$1,'reference',$2,'unit',$3,'expected',$4,'observed',$5,'comparable',$6)
$$;

-- Reconcile the stored assertion/transfer rows rather than the staging row count.
-- Existing editions can be checked against retained publisher fields. A replay
-- of the pinned file supplies the independent archive and parser counts.
CREATE FUNCTION core.reconcile_official_import(src text, archive text, rule text, edition text,
    expected_rows integer DEFAULT NULL, parsed_rows integer DEFAULT NULL, expected_records integer DEFAULT NULL,
    expected_usd numeric DEFAULT NULL, summaries jsonb DEFAULT NULL) RETURNS void LANGUAGE plpgsql AS $$
DECLARE
    receipt core.import_run; snapshot core.connector_snapshot; ids uuid[]; actual_count integer;
    actual_amount numeric; retained_amount numeric; checks jsonb; summary jsonb;
BEGIN
    SELECT * INTO STRICT receipt FROM core.import_run
      WHERE (dataset,source,archive_sha256,sample_rule)=('public_record',src,archive,rule) FOR UPDATE;
    checks := jsonb_build_array(core.import_comparison('archive_rows','checksum-pinned publisher file','records',expected_rows,parsed_rows));
    IF src IN ('fec','irs') THEN
        SELECT array_agg(a.id),count(a.id) INTO ids,actual_count FROM core.assertion a
        JOIN core.source_record s ON (s.dataset,s.id)=(a.dataset,a.source_id)
        WHERE s.dataset=receipt.dataset AND s.terms_key=receipt.terms_key AND s.checksum_sha256=archive
          AND a.predicate=CASE src WHEN 'irs' THEN 'identified_in_filing' ELSE 'listed_in_register' END;
        expected_records := coalesce(expected_records,least(30,receipt.eligible_count));
    ELSIF src='fec-committee-transfers' THEN
        SELECT * INTO STRICT snapshot FROM core.connector_snapshot
        WHERE source=src AND period=receipt.period
        ORDER BY created_at DESC,digest DESC LIMIT 1;
        -- An old verified snapshot cannot reinstate its retired membership.
        IF snapshot.digest<>edition OR snapshot.source_hashes->>'transactions'<>archive THEN RETURN; END IF;
        WITH docs AS (
            SELECT id,original FROM core.source_record WHERE dataset=receipt.dataset AND terms_key=receipt.terms_key
            AND original->>'FILING_SNAPSHOT_SHA256'=snapshot.source_hashes->>'filings'
            AND original->>'DISBURSEMENT_SNAPSHOT_SHA256'=snapshot.source_hashes->>'disbursements'
        ), amounts AS (
            SELECT a.id,t.amount FROM core.assertion a JOIN docs s ON s.id=a.source_id
            JOIN core.transfer t ON (t.dataset,t.assertion_id)=(a.dataset,a.id)
            WHERE a.dataset=receipt.dataset AND NOT EXISTS(SELECT FROM core.assertion later
                WHERE (later.dataset,later.claim_key)=(a.dataset,a.claim_key) AND later.revision>a.revision)
        )
        SELECT array_agg(id),count(*),coalesce(sum(amount),0),
          (SELECT coalesce(sum((original->>'DISBURSEMENT_USD')::numeric),0) FROM docs)
        INTO ids,actual_count,actual_amount,retained_amount FROM amounts;
        expected_records := coalesce(expected_records,snapshot.verified_count);
        checks := checks || jsonb_build_array(core.import_comparison('itemized_amount','matched Schedule B items',
            'USD',coalesce(expected_usd,retained_amount),actual_amount));
        IF coalesce(jsonb_array_length(summaries),0)=0 THEN
            SELECT jsonb_agg(jsonb_build_object('file_number',c.reference,'total_disbursements',c.expected))
            INTO summaries FROM core.import_control c JOIN core.import_assessment old ON (old.dataset,old.id)=(c.dataset,c.assessment_id)
            WHERE old.dataset=receipt.dataset AND old.id=receipt.assessment_id AND old.edition=snapshot.digest
              AND c.control='filing_disbursements' AND c.reference ~ '^[0-9]+$';
        END IF;
        IF coalesce(jsonb_array_length(summaries),0)=0 THEN
            checks := checks || jsonb_build_array(core.import_comparison('filing_disbursements','whole filing outside sample','USD',NULL,NULL,false));
        ELSE
            FOR summary IN SELECT * FROM jsonb_array_elements(summaries) LOOP
                checks := checks || jsonb_build_array(core.import_comparison('filing_disbursements',
                  summary->>'file_number','USD',(summary->>'total_disbursements')::numeric,NULL,false));
            END LOOP;
        END IF;
    ELSE
        RAISE EXCEPTION 'No declared controls for connector %',src;
    END IF;
    checks := checks || jsonb_build_array(core.import_comparison('sample_records','eligible selected publisher records',
        'records',expected_records,actual_count));
    PERFORM core.store_import_assessment(receipt.dataset,src,archive,rule,edition,checks,ids);
END $$;

-- Backfill previously admitted official runs without fetching or replacing data.
DO $$
DECLARE r core.import_run; edition text;
BEGIN
    FOR r IN SELECT * FROM core.import_run WHERE dataset='public_record' AND source IN ('fec','irs','fec-committee-transfers') LOOP
        edition := r.archive_sha256;
        IF r.source='fec-committee-transfers' THEN
            SELECT digest INTO edition FROM core.connector_snapshot WHERE source=r.source AND period=r.period
              AND source_hashes->>'transactions'=r.archive_sha256 ORDER BY created_at DESC,digest DESC LIMIT 1;
        END IF;
        IF edition IS NOT NULL THEN PERFORM core.reconcile_official_import(r.source,r.archive_sha256,r.sample_rule,edition); END IF;
    END LOOP;
END $$;

CREATE OR REPLACE VIEW api.coverage WITH (security_barrier=true) AS
SELECT i.dataset::text,i.source,i.period,i.jurisdiction,i.archive_sha256,i.sample_rule,i.eligible_count,i.selected_count,i.imported_at,
    CASE WHEN result.mismatch THEN 'unreconciled' WHEN result.items IS NULL THEN 'unchecked'
        WHEN result.partial THEN 'partial' ELSE 'matched' END AS reconciliation_status,
    coalesce(result.items,'{}'::jsonb) AS reconciliation_checks
FROM core.import_run i JOIN core.admitted_terms t USING(terms_key)
LEFT JOIN LATERAL (
    SELECT bool_or(status='mismatch') mismatch,bool_or(status IN ('unavailable','not_comparable')) partial,
        jsonb_object_agg(control,status) items
    FROM (SELECT c.control, CASE WHEN bool_or(c.status='mismatch') THEN 'mismatch'
        WHEN bool_or(c.status='unavailable') THEN 'unavailable'
        WHEN bool_or(c.status='not_comparable') THEN 'not_comparable' ELSE 'matched' END AS status
        FROM core.import_control c WHERE (c.dataset,c.assessment_id)=(i.dataset,i.assessment_id) GROUP BY c.control) controls
) result ON true
WHERE (t.policy->>'allow_display')::boolean AND i.dataset=CASE WHEN pg_has_role(current_user,'em_demo_reader','member')
    THEN 'synthetic'::core.dataset ELSE 'public_record'::core.dataset END;

CREATE VIEW api.unreconciled_assertion WITH (security_barrier=true) AS
SELECT DISTINCT a.id FROM api.coverage c JOIN core.import_run i
    ON (i.dataset::text,i.source,i.archive_sha256,i.sample_rule)=(c.dataset,c.source,c.archive_sha256,c.sample_rule)
JOIN core.import_assessed_assertion m ON (m.dataset,m.assessment_id)=(i.dataset,i.assessment_id)
JOIN api.relationship a ON (a.dataset,a.id)=(c.dataset,m.assertion_id)
WHERE c.reconciliation_status='unreconciled';

GRANT SELECT ON api.unreconciled_assertion TO em_reader,em_demo_reader;
GRANT SELECT ON api.coverage TO em_reader,em_demo_reader;
