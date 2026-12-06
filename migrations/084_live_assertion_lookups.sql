-- Look up the latest review and current transfer by the assertion key.
-- Expose the resolved endpoints before composing reader queries so an
-- account filter can limit the input to that account's active members.
CREATE INDEX assertion_filing_read ON core.assertion(dataset,source_id,id);
CREATE INDEX assertion_category_read ON core.assertion(dataset,predicate,id);

CREATE VIEW core.reader_assertion WITH (security_barrier=true) AS
WITH endpoints AS MATERIALIZED (SELECT dataset,id,canonical_id FROM core.entity_member),
     sources AS MATERIALIZED (SELECT dataset,id FROM api.source)
SELECT a.dataset db_dataset,a.dataset::text,a.id,a.claim_key,a.revision,payer.canonical_id AS subject,a.predicate,payee.canonical_id AS object,
       a.classification::text,a.attribution,a.limitations,
       a.effective_from,a.effective_to,a.methodology,a.source_id,a.locator,
       EXISTS (SELECT FROM core.citation c JOIN sources cs ON cs.id=c.source_id
           WHERE (c.dataset,c.assertion_id)=(a.dataset,a.id) AND c.stance='challenges'
             AND cs.dataset=c.dataset::text) AS challenged,api.period_label(a.effective_from,a.partial_from) AS effective_start_period,
       api.period_label(a.effective_to,a.partial_to) AS effective_end_period,
       review.rule_name AS review_rule,review.rule_version,review.decided_at AS review_time,rule.basis AS review_rule_basis
FROM core.assertion a
JOIN endpoints payer ON (payer.dataset,payer.id)=(a.dataset::text,a.subject)
JOIN endpoints payee ON (payee.dataset,payee.id)=(a.dataset::text,a.object)
JOIN LATERAL (
    SELECT r.decision,r.rule_name,r.rule_version,r.decided_at FROM core.claim_review r
    WHERE (r.dataset,r.assertion_id)=(a.dataset,a.id) ORDER BY r.id DESC LIMIT 1
) review ON true
LEFT JOIN core.review_rule rule ON (rule.name,rule.version)=(review.rule_name,review.rule_version)
WHERE a.dataset=CASE WHEN pg_has_role(current_user,'em_demo_reader','member')
    THEN 'synthetic'::core.dataset ELSE 'public_record'::core.dataset END
AND (a.dataset,a.id) NOT IN (SELECT dataset,id FROM core.suppressed_assertion)
AND (a.dataset,a.id) NOT IN (SELECT c.dataset,c.assertion_id FROM core.citation c
    JOIN core.hidden_source hidden ON (hidden.dataset,hidden.id)=(c.dataset,c.source_id))
AND review.decision='accept' AND a.predicate NOT IN ('pursues','beneficiary_of','benefits_from','potentially_benefits_from','has_beneficiary','causes','caused_by','contributes_to_outcome') AND NOT EXISTS(SELECT FROM core.assertion later WHERE
    (later.dataset,later.claim_key)=(a.dataset,a.claim_key) AND later.revision>a.revision)
AND (a.dataset::text,a.source_id) IN (SELECT dataset,id FROM sources);

-- Categories need one admitted assertion each. Geography retains its existing reader.
-- Both the interactive reader and the edition compiler use the same admitted options.
CREATE OR REPLACE VIEW api.research_filter_option WITH (security_barrier=true) AS
WITH allowed AS MATERIALIZED (SELECT * FROM api.place),
    options AS (
      SELECT 'category' AS key,predicate AS value,predicate AS label,NULL::text code,NULL::text code_scheme,
        NULL::text reference_url,NULL::text locator,NULL::date valid_from FROM (
        SELECT t.name AS predicate FROM core.relationship_type t
        CROSS JOIN LATERAL (
          SELECT 1 FROM core.reader_assertion r WHERE r.predicate=t.name LIMIT 1
        ) admitted
      ) categories
      UNION ALL SELECT 'place',p.place_id::text,p.place,p.code,p.code_scheme,g.reference_url,g.locator,api.period_start(g.valid_from_period)
        FROM allowed p JOIN api.geographic_reference g ON g.version_id=p.place_version_id AND g.dataset=p.dataset
      UNION ALL SELECT 'role',role,role,NULL,NULL,NULL,NULL,NULL FROM allowed
    ), distinct_options AS (
      SELECT DISTINCT ON (key,value) * FROM options /* metric:filter_order */ ORDER BY key,value,valid_from DESC NULLS LAST,label
    ) SELECT key,value,label,code,code_scheme,reference_url,locator FROM distinct_options;
GRANT SELECT ON api.research_filter_option TO em_reader,em_demo_reader;
