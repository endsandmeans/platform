-- The itemized record and filing image are distinct publisher representations.
-- Derive the supplementary link only from the reviewed, public FEC item ID.
CREATE OR REPLACE VIEW api.source WITH (security_barrier=true) AS
SELECT dataset::text,id,publisher,source_key,version,original_url,retrieved_at,
       published_on,filed_on,license,source_kind,extraction,transformation,checksum_sha256,
       CASE WHEN dataset='public_record' AND publisher='Federal Election Commission'
              AND original->>'SCHEDULE_B_SUB_ID' ~ '^[0-9]{1,20}$'
         THEN 'https://api.open.fec.gov/v1/schedules/schedule_b/'||(original->>'SCHEDULE_B_SUB_ID')||'/?api_key=DEMO_KEY'
       END AS publisher_item_url
FROM core.source_record WHERE redistributable AND dataset=CASE
    WHEN pg_has_role(current_user,'em_demo_reader','member') THEN 'synthetic'::core.dataset
    ELSE 'public_record'::core.dataset END;
