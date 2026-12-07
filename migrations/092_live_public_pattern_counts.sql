-- Check the current approval and filing for each receipt candidate. The
-- callers below check both resolved endpoints against the reader's published
-- organization class before accepting a witness.
CREATE FUNCTION core.pattern_receipt_claims(ids uuid[])
RETURNS TABLE(db_dataset core.dataset,id uuid,source_id uuid,subject uuid,object uuid)
LANGUAGE sql STABLE AS $$
WITH candidates AS MATERIALIZED (
    SELECT a.* FROM core.assertion a WHERE a.dataset='synthetic' AND a.id=ANY(ids)
),
    sources AS MATERIALIZED (SELECT dataset,id FROM api.source),
    suppressed AS MATERIALIZED (
        SELECT dataset,family FROM core.active_suppression WHERE kind='assertion'
    ),
    hidden AS MATERIALIZED (SELECT dataset,id FROM core.hidden_source),
    admitted AS MATERIALIZED (
    SELECT a.dataset AS db_dataset,a.id,a.source_id,a.subject,a.object
    FROM candidates a
    JOIN sources source ON (source.dataset,source.id)=(a.dataset::text,a.source_id)
    JOIN LATERAL (
        SELECT r.decision FROM core.claim_review r
        WHERE (r.dataset,r.assertion_id)=(a.dataset,a.id) ORDER BY r.id DESC LIMIT 1
    ) review ON true
    WHERE a.classification='documented' AND review.decision='accept'
      AND a.predicate NOT IN ('pursues','beneficiary_of','benefits_from','potentially_benefits_from','has_beneficiary',
          'causes','caused_by','contributes_to_outcome')
      AND (a.dataset,a.claim_key) NOT IN (SELECT dataset,family FROM suppressed)
      AND NOT EXISTS (SELECT FROM core.assertion later WHERE
          (later.dataset,later.claim_key)=(a.dataset,a.claim_key) AND later.revision>a.revision)
      AND NOT EXISTS (
          SELECT FROM core.citation c
          WHERE (c.dataset,c.assertion_id)=(a.dataset,a.id) AND (
            (c.dataset,c.source_id) IN (SELECT dataset,id FROM hidden)
            OR (c.stance='challenges' AND (c.dataset::text,c.source_id) IN (SELECT dataset,id FROM sources))))
)
SELECT * FROM admitted
$$;
REVOKE ALL ON FUNCTION core.pattern_receipt_claims(uuid[]) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION core.pattern_receipt_claims(uuid[]) TO em_funding_lookup;

-- The witness only needs admission and the current transfer key.
CREATE FUNCTION core.funding_count_receipts(ids uuid[])
RETURNS TABLE(assertion_id uuid,source_id uuid,payer uuid,payee uuid,currency text,amount numeric)
LANGUAGE sql STABLE
SET plan_cache_mode=force_custom_plan
SET from_collapse_limit=1
SET join_collapse_limit=1
SET enable_nestloop=off
SET enable_mergejoin=off
SET work_mem='64MB'
SET jit=off
AS $$
SELECT a.id,a.source_id,a.subject,a.object,t.currency,t.amount FROM core.pattern_receipt_claims(ids) a JOIN core.transfer t
  ON (t.dataset,t.assertion_id)=(a.db_dataset,a.id)
WHERE NOT EXISTS (
    SELECT FROM core.transfer later
    WHERE (later.dataset,later.namespace,later.transaction_key)=(t.dataset,t.namespace,t.transaction_key)
        AND later.version>t.version)
$$;
REVOKE ALL ON FUNCTION core.funding_count_receipts(uuid[]) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION core.funding_count_receipts(uuid[]) TO em_funding_lookup;

-- A complete bucket with one possible payer reaches 100% if any current
-- positive payment survives admission. Fall back whenever raw inputs can
-- change that proof. Count distinct committees across original currencies.
CREATE FUNCTION core.single_source_population()
RETURNS uuid[]
LANGUAGE sql STABLE AS $$
WITH org AS MATERIALIZED (
    SELECT id,bool_or(org_class='committee') AS committee FROM api.organization_class GROUP BY id
), aliases AS MATERIALIZED (
    SELECT origin,survivor FROM api.entity_redirect WHERE dataset='synthetic'
), receipts AS MATERIALIZED (
    SELECT coalesce(rp.survivor,a.subject) AS payer,c.id AS payee,t.currency,t.amount,t.assertion_id
    FROM core.transfer t JOIN core.assertion a ON (a.dataset,a.id)=(t.dataset,t.assertion_id)
    LEFT JOIN aliases rq ON rq.origin=a.object
    JOIN org c ON c.id=coalesce(rq.survivor,a.object) AND c.committee
    LEFT JOIN aliases rp ON rp.origin=a.subject
    WHERE t.dataset='synthetic' AND a.classification='documented'
), candidates AS MATERIALIZED (
    SELECT r.payee,r.currency,bool_and(r.amount IS NOT NULL AND r.amount>=0) AND
      min(r.payer::text)=max(r.payer::text) AS single_donor,
      min(r.payer::text)::uuid AS payer, (min(r.assertion_id::text) FILTER (WHERE r.amount>0))::uuid AS witness
    FROM receipts r GROUP BY r.payee,r.currency
), initial AS MATERIALIZED (
    SELECT c.payee,c.currency,c.witness FROM candidates c JOIN org donor ON donor.id=c.payer
    WHERE c.single_donor AND c.witness IS NOT NULL
), admitted AS MATERIALIZED (
    SELECT i.payee,i.currency FROM initial i
    JOIN core.funding_count_receipts(ARRAY(SELECT witness FROM initial)) p ON p.assertion_id=i.witness
), unresolved AS MATERIALIZED (
    SELECT i.payee,i.currency FROM initial i
    WHERE NOT EXISTS(SELECT FROM admitted a WHERE (a.payee,a.currency)=(i.payee,i.currency))
), replacement AS MATERIALIZED (
    SELECT r.payee,r.currency
    FROM (SELECT array_agg(r.assertion_id) ids FROM unresolved u JOIN receipts r USING(payee,currency)
          WHERE r.amount>0 HAVING count(*)>0) pending
    CROSS JOIN LATERAL core.funding_count_receipts(pending.ids) p JOIN receipts r USING(assertion_id)
)
SELECT CASE WHEN EXISTS(SELECT FROM candidates WHERE NOT single_donor) THEN NULL
            ELSE ARRAY(SELECT DISTINCT payee FROM (SELECT * FROM admitted UNION ALL SELECT * FROM replacement) q ORDER BY payee)
       END;
$$;
REVOKE ALL ON FUNCTION core.single_source_population() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION core.single_source_population() TO em_funding_lookup;

-- Inspect only the presence of protected inputs. No contributor field is returned.
GRANT SELECT(dataset,role) ON core.participant_line TO em_funding_lookup;
GRANT SELECT(dataset,attribute,series) ON core.entity_attribute TO em_funding_lookup;
CREATE FUNCTION api.public_single_source_population(donor_share numeric)
RETURNS uuid[]
LANGUAGE plpgsql STABLE SECURITY DEFINER
SET search_path=pg_catalog
SET plan_cache_mode=force_custom_plan
SET join_collapse_limit=1
SET from_collapse_limit=1
SET enable_nestloop=off
SET enable_mergejoin=off
SET work_mem='64MB'
SET jit=off
AS $$
BEGIN
    IF NOT pg_has_role(CASE current_setting('role') WHEN 'none' THEN session_user ELSE current_setting('role') END,
                       'em_demo_reader','member') THEN
        RETURN NULL;
    END IF;
    IF donor_share IS NULL OR donor_share>100
        OR EXISTS (SELECT FROM core.entity_attribute WHERE dataset='synthetic'
                    AND attribute='registration_detail' AND series IN ('formation','scheduled_election'))
        OR EXISTS (SELECT FROM core.expenditure_source_candidate)
        OR EXISTS (SELECT FROM core.participant_line WHERE dataset='synthetic' AND role='contributor') THEN
        RETURN NULL;
    END IF;
    RETURN core.single_source_population();
END $$;
ALTER FUNCTION api.public_single_source_population(numeric) OWNER TO em_funding_lookup;
REVOKE ALL ON FUNCTION api.public_single_source_population(numeric) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION api.public_single_source_population(numeric) TO em_reader,em_demo_reader;

ALTER FUNCTION api.public_mechanisms_possible() SET enable_nestloop=off;
ALTER FUNCTION api.public_mechanisms_possible() SET work_mem='64MB';

-- Once the complete population is known, hydrate only the requested page.
CREATE FUNCTION api.public_single_source_evidence(ids uuid[])
RETURNS TABLE(entity_id uuid,unit text,observed text,evidence jsonb)
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path=pg_catalog
SET plan_cache_mode=force_custom_plan
SET join_collapse_limit=1
SET from_collapse_limit=1
SET enable_nestloop=off
SET enable_mergejoin=off
SET work_mem='32MB'
SET jit=off
AS $$
WITH allowed AS MATERIALIZED (
    SELECT ids AS recipients WHERE pg_has_role(CASE current_setting('role') WHEN 'none' THEN session_user
      ELSE current_setting('role') END,'em_demo_reader','member')
      AND NOT EXISTS (SELECT FROM core.participant_line WHERE dataset='synthetic' AND role='contributor')
), aliases AS MATERIALIZED (
    SELECT origin,survivor FROM api.entity_redirect WHERE dataset='synthetic'
), receipts AS MATERIALIZED (
    SELECT coalesce(sender.survivor,p.payer) payer,coalesce(recipient.survivor,p.payee) payee,
           p.currency,p.amount,p.source_id,p.assertion_id
    FROM allowed a CROSS JOIN LATERAL core.funding_count_receipts(core.funding_claims(NULL,a.recipients)) p
    LEFT JOIN aliases sender ON sender.origin=p.payer
    LEFT JOIN aliases recipient ON recipient.origin=p.payee
    WHERE coalesce(recipient.survivor,p.payee)=ANY(a.recipients)
), org AS MATERIALIZED (
    SELECT id,bool_or(org_class='committee') AS committee FROM api.organization_class GROUP BY id
)
SELECT r.payee,r.currency,'100.0000'::text,
    jsonb_agg(jsonb_build_object('source_id',r.source_id,'assertion_id',r.assertion_id) ORDER BY r.assertion_id)
FROM receipts r JOIN org committee ON committee.id=r.payee AND committee.committee
LEFT JOIN org payer ON payer.id=r.payer
GROUP BY r.payee,r.currency
HAVING count(DISTINCT r.payer)=1
  AND bool_and(r.amount IS NOT NULL AND r.amount>=0 AND payer.id IS NOT NULL)
  AND sum(r.amount)>0
$$;
ALTER FUNCTION api.public_single_source_evidence(uuid[]) OWNER TO em_funding_lookup;
REVOKE ALL ON FUNCTION api.public_single_source_evidence(uuid[]) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION api.public_single_source_evidence(uuid[]) TO em_reader,em_demo_reader;
