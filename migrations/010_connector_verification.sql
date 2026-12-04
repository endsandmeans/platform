-- A verified connector release has immutable source fingerprints and coverage.
-- Replaying an older release must not restore superseded financial assertions.
CREATE TABLE core.connector_snapshot (
    source text NOT NULL, period text NOT NULL, digest text NOT NULL CHECK(digest ~ '^[a-f0-9]{64}$'),
    source_hashes jsonb NOT NULL, eligible_count integer NOT NULL,
    sampled_count integer NOT NULL, verified_count integer NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY(source,period,digest),
    CHECK(eligible_count>=sampled_count AND sampled_count>=verified_count AND verified_count>=0)
);
CREATE TRIGGER connector_snapshot_history BEFORE UPDATE OR DELETE ON core.connector_snapshot
    FOR EACH ROW EXECUTE FUNCTION core.immutable();

CREATE OR REPLACE VIEW api.filing_field WITH (security_barrier=true) AS
SELECT s.id AS source_id,kv.key AS field,kv.value
FROM api.source s JOIN core.source_record r ON (s.dataset,s.id)=(r.dataset::text,r.id)
CROSS JOIN LATERAL jsonb_each_text(r.original) kv
WHERE kv.key IN ('CMTE_ID','CMTE_NM','CMTE_TP','OBJECT_ID','EIN','TAXPAYER_NAME','RETURN_TYPE','TAX_PERIOD','SUB_DATE',
    'OTHER_ID','TRANSACTION_TP','TRANSACTION_DT','BULK_AMOUNT_USD','DISBURSEMENT_USD','IMAGE_NUM','FILE_NUM','TRAN_ID',
    'SUB_ID','SCHEDULE_B_SUB_ID','ORIGINAL_FILE_NUM','VERIFIED_FILE_NUM','FILING_SNAPSHOT_SHA256','DISBURSEMENT_SNAPSHOT_SHA256');
