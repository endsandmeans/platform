-- One exact, reviewed institutional role is required even for a fictional person.
-- Production person sources require a future policy decision before collection.
CREATE FUNCTION core.guard_person_entity() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    IF NEW.kind='person' AND NEW.dataset='public_record' THEN
        RAISE EXCEPTION 'Real person collection requires an approved people policy';
    END IF;
    RETURN NEW;
END $$;
CREATE TRIGGER person_collection BEFORE INSERT ON core.entity
FOR EACH ROW EXECUTE FUNCTION core.guard_person_entity();

CREATE FUNCTION core.guard_person_field() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE person boolean;
BEGIN
    SELECT kind='person' INTO person FROM core.entity WHERE (dataset,id)=(NEW.dataset,NEW.entity_id);
    IF TG_TABLE_NAME='external_id' THEN
        IF person THEN RAISE EXCEPTION 'Personal identifiers cannot be stored'; END IF;
    ELSIF person AND NEW.attribute NOT IN ('name','type','leadership_role') THEN
        RAISE EXCEPTION 'Person attributes are limited to identity and documented capacity';
    ELSIF NEW.attribute='type' AND (NEW.value='person') IS DISTINCT FROM person THEN
        RAISE EXCEPTION 'Person type requires its protected entity kind';
    END IF;
    RETURN NEW;
END $$;
CREATE TRIGGER person_identifier BEFORE INSERT OR UPDATE ON core.external_id FOR EACH ROW EXECUTE FUNCTION core.guard_person_field();
CREATE TRIGGER person_attribute BEFORE INSERT ON core.entity_attribute FOR EACH ROW EXECUTE FUNCTION core.guard_person_field();

CREATE VIEW core.person_capacity AS
SELECT a.dataset,a.entity_id,a.id AS attribute_id,a.revision,a.value AS role,a.source_id,a.locator,i.id AS institution_id
FROM core.ranked_attributes a
JOIN core.entity p ON (p.dataset,p.id)=(a.dataset,a.entity_id) AND p.kind='person' AND p.publishable
JOIN core.entity i ON i.dataset=a.dataset AND i.id::text=a.series AND i.kind='organization' AND i.publishable
JOIN core.source_record s ON (s.dataset,s.id)=(a.dataset,a.source_id)
JOIN core.admitted_terms terms USING(terms_key)
WHERE a.dataset='synthetic' AND a.position=1 AND a.attribute='leadership_role'
  AND a.reviewed AND a.classification='documented' AND a.locator='public_capacity.role'
  AND s.source_kind='primary' AND s.record_cleared AND (terms.policy->>'allow_display')::boolean
  AND s.original->'public_capacity'=jsonb_build_object('person',p.id,'institution',i.id,'role',a.value)
  AND NOT EXISTS(SELECT FROM core.source_record later WHERE
      (later.dataset,later.publisher,later.source_key)=(s.dataset,s.publisher,s.source_key) AND later.version>s.version)
  AND NOT EXISTS(SELECT FROM core.suppressed_source withheld WHERE (withheld.dataset,withheld.id)=(s.dataset,s.id))
  AND NOT EXISTS(SELECT FROM core.active_merge m WHERE (m.dataset,m.origin)=(i.dataset,i.id))
  AND NOT EXISTS(SELECT FROM core.active_suppression withheld WHERE withheld.dataset=a.dataset
      AND withheld.kind='entity' AND withheld.target_id IN (p.id,i.id));

-- Only explicitly inspected fictional shared metadata can survive the withdrawal
-- of a person in the same document. The source bytes are never exposed by this view.
CREATE TABLE core.synthetic_shared_document (
    dataset core.dataset NOT NULL CHECK(dataset='synthetic'), source_id uuid NOT NULL,
    PRIMARY KEY(dataset,source_id), FOREIGN KEY(dataset,source_id) REFERENCES core.source_record
);
CREATE VIEW core.person_documents AS
WITH people AS MATERIALIZED (SELECT dataset,id FROM core.entity WHERE kind='person'),
     claims AS (SELECT p.dataset,p.id AS person_id,a.id,a.source_id FROM people p JOIN core.assertion a
       ON a.dataset=p.dataset AND p.id IN(a.subject,a.object))
SELECT p.dataset,p.id AS person_id,x.source_id FROM people p JOIN core.entity_source x ON (x.dataset,x.entity_id)=(p.dataset,p.id)
UNION SELECT p.dataset,p.id,a.source_id FROM people p JOIN core.entity_attribute a ON (a.dataset,a.entity_id)=(p.dataset,p.id)
UNION SELECT p.dataset,p.id,s.id FROM people p JOIN core.source_record s ON s.dataset=p.dataset
    AND s.original#>>'{public_capacity,person}'=p.id::text
UNION SELECT dataset,person_id,source_id FROM claims
UNION SELECT a.dataset,a.person_id,c.source_id FROM claims a JOIN core.citation c ON (c.dataset,c.assertion_id)=(a.dataset,a.id);

CREATE OR REPLACE VIEW core.hidden_source AS
WITH hidden_entities AS (
    SELECT dataset,target_id AS id FROM core.active_suppression WHERE kind='entity' AND dataset='public_record'
), private_claims AS (
    SELECT dataset,id FROM core.suppressed_assertion WHERE dataset='public_record'
    UNION SELECT a.dataset,a.id FROM hidden_entities e JOIN core.assertion a
        ON a.dataset=e.dataset AND (a.subject=e.id OR a.object=e.id)
)
SELECT dataset,id FROM core.suppressed_source
-- Official records retain publisher identifiers and links to their original subject or transaction.
-- Withhold the supporting single-record documents when any of those fields could reconstruct the target.
UNION SELECT a.dataset,a.source_id FROM core.suppressed_attribute a WHERE a.dataset='public_record'
UNION SELECT x.dataset,x.source_id FROM hidden_entities e JOIN core.entity_source x ON (x.dataset,x.entity_id)=(e.dataset,e.id)
UNION SELECT a.dataset,a.source_id FROM private_claims e JOIN core.assertion a USING(dataset,id)
UNION SELECT c.dataset,c.source_id FROM private_claims e JOIN core.citation c ON (c.dataset,c.assertion_id)=(e.dataset,e.id)
UNION SELECT d.dataset,d.source_id FROM core.person_documents d
WHERE NOT EXISTS(SELECT FROM core.person_capacity c WHERE (c.dataset,c.entity_id)=(d.dataset,d.person_id))
  AND NOT EXISTS(SELECT FROM core.synthetic_shared_document shared WHERE (shared.dataset,shared.source_id)=(d.dataset,d.source_id));

CREATE OR REPLACE VIEW core.visible_entity WITH (security_barrier=true) AS
WITH documents AS MATERIALIZED (SELECT id,dataset FROM api.source),
authorized AS MATERIALIZED (
  SELECT x.dataset,x.entity_id FROM core.entity_source x LEFT JOIN documents s
    ON (x.dataset::text,x.source_id)=(s.dataset,s.id)
  GROUP BY x.dataset,x.entity_id HAVING bool_and(s.id IS NOT NULL)
), attributes AS (
  SELECT a.dataset,a.entity_id,
    max(a.value) FILTER (WHERE a.attribute='name') AS name,
    max(a.classification::text) FILTER (WHERE a.attribute='name') AS name_classification,
    max(a.classification::text) FILTER (WHERE a.attribute='type') AS type_classification,
    max(a.value) FILTER (WHERE a.attribute='type') AS kind,
    (max(a.source_id::text) FILTER (WHERE a.attribute='name'))::uuid AS name_source_id,
    (max(a.source_id::text) FILTER (WHERE a.attribute='type'))::uuid AS type_source_id,
    (max(core.attribute_reference(a.entity_id,a.attribute,a.series,a.source_id,a.locator)::text)
        FILTER (WHERE a.attribute='name'))::uuid AS name_attribute_id,
    (max(core.attribute_reference(a.entity_id,a.attribute,a.series,a.source_id,a.locator)::text)
        FILTER (WHERE a.attribute='type'))::uuid AS type_attribute_id
  FROM core.ranked_attributes a WHERE a.position=1 AND a.reviewed AND a.attribute IN ('name','type')
    AND a.dataset=CASE WHEN pg_has_role(current_user,'em_demo_reader','member') THEN 'synthetic'::core.dataset ELSE 'public_record'::core.dataset END
    AND a.source_id IN (SELECT id FROM documents)
  GROUP BY a.dataset,a.entity_id
)
SELECT e.dataset::text,e.id,a.kind,a.name,a.name_source_id,a.name_attribute_id,a.type_source_id,a.type_attribute_id,a.name_classification,a.type_classification
FROM core.entity e JOIN attributes a ON (a.dataset,a.entity_id)=(e.dataset,e.id)
WHERE (e.dataset,e.id) NOT IN (SELECT dataset,target_id FROM core.active_suppression WHERE kind='entity') AND e.publishable AND a.name IS NOT NULL AND a.kind IS NOT NULL
  AND (e.dataset,e.id) IN (SELECT * FROM authorized) AND a.kind NOT IN ('objective','outcome')
  AND (a.kind<>'campaign' OR (e.dataset::text,e.id) IN(SELECT dataset,entity_id FROM core.permitted_campaign_declaration))
  AND (e.kind<>'person' AND a.kind<>'person' OR e.kind='person' AND a.kind='person' AND EXISTS(
    SELECT FROM core.person_capacity c WHERE (c.dataset,c.entity_id)=(e.dataset,e.id)
      AND (c.dataset::text,c.source_id) IN (SELECT dataset,id FROM documents)
      AND (c.dataset,c.institution_id) IN (SELECT * FROM authorized)
      AND EXISTS(SELECT FROM attributes i WHERE (i.dataset,i.entity_id)=(c.dataset,c.institution_id)
          AND i.kind='organization' AND i.name IS NOT NULL)));

CREATE VIEW api.person_capacity WITH (security_barrier=true) AS
SELECT c.dataset::text,c.entity_id,c.institution_id,i.name AS institution_name,c.role,c.source_id,c.locator,c.revision,
       core.attribute_reference(c.entity_id,'leadership_role',c.institution_id::text,c.source_id,c.locator) AS id
FROM core.person_capacity c JOIN api.entity p ON (p.dataset,p.id)=(c.dataset::text,c.entity_id)
JOIN api.entity i ON (i.dataset,i.id)=(c.dataset::text,c.institution_id)
JOIN api.source s ON (s.dataset,s.id)=(c.dataset::text,c.source_id);
GRANT SELECT ON api.person_capacity TO em_reader,em_demo_reader;

CREATE OR REPLACE VIEW api.source WITH (security_barrier=true) AS
SELECT s.dataset::text,s.id,s.publisher,s.source_key,s.version,s.original_url,s.retrieved_at,
       s.published_on,s.filed_on,t.policy->>'license_name' AS license,s.source_kind,s.extraction,s.transformation,s.checksum_sha256,
       CASE WHEN s.dataset='public_record' AND s.publisher='Federal Election Commission'
                 AND s.original->>'SCHEDULE_B_SUB_ID' ~ '^[0-9]{1,20}$'
         THEN 'https://api.open.fec.gov/v1/schedules/schedule_b/'||(s.original->>'SCHEDULE_B_SUB_ID')||'/?api_key=DEMO_KEY' END publisher_item_url,
       t.terms_key,t.policy->>'attribution' attribution,t.policy->>'terms_url' terms_url,
       (t.policy->>'allow_export')::boolean AND (t.policy->>'allow_redistribution')::boolean
       AND NOT EXISTS (SELECT FROM core.person_documents d WHERE (d.dataset,d.source_id)=(s.dataset,s.id)
            AND NOT EXISTS (SELECT FROM core.synthetic_shared_document reviewed
                WHERE (reviewed.dataset,reviewed.source_id)=(s.dataset,s.id))) AS export_allowed,
       api.period_label(s.published_on,s.partial_publication) AS publication_period,
       api.period_precision(api.period_label(s.published_on,s.partial_publication)) AS publication_period_precision,
       api.period_label(s.filed_on,s.partial_filing) AS filing_period,
       api.period_precision(api.period_label(s.filed_on,s.partial_filing)) AS filing_period_precision,
       s.reporting_start::text AS reporting_start,
       api.period_precision(s.reporting_start::text) AS reporting_start_precision,
       s.reporting_end::text AS reporting_end,
       api.period_precision(s.reporting_end::text) AS reporting_end_precision,s.fiscal_year,s.calendar_year
FROM core.source_record s JOIN core.admitted_terms t USING(terms_key)
WHERE (s.dataset,s.id) NOT IN (SELECT dataset,id FROM core.hidden_source) AND s.record_cleared AND (t.policy->>'allow_display')::boolean AND s.dataset=CASE
    WHEN pg_has_role(current_user,'em_demo_reader','member') THEN 'synthetic'::core.dataset
    ELSE 'public_record'::core.dataset END;

-- A capacity document stores only its institutional statement. No incidental
-- personal fields can enter this record, including through offline input.
CREATE FUNCTION core.guard_capacity_document() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE evidence jsonb := NEW.original->'public_capacity';
BEGIN
    IF NEW.dataset<>'synthetic' OR jsonb_typeof(evidence) IS DISTINCT FROM 'object'
       OR NEW.original-'public_capacity'<>'{}' OR evidence-ARRAY['person','institution','role']<>'{}'
       OR NOT (evidence ?& ARRAY['person','institution','role'])
       OR evidence->>'role' NOT IN ('Director','Officer','Trustee','Board member','Public official')
       OR jsonb_typeof(evidence->'role') IS DISTINCT FROM 'string'
       OR NOT EXISTS(SELECT FROM core.entity p JOIN core.entity i ON i.dataset=p.dataset
            WHERE p.dataset=NEW.dataset AND p.id::text=evidence->>'person' AND p.kind='person'
              AND i.id::text=evidence->>'institution' AND i.kind='organization') THEN
        RAISE EXCEPTION 'Capacity source requires only an admitted institutional statement';
    END IF;
    RETURN NEW;
END $$;
CREATE TRIGGER capacity_input BEFORE INSERT ON core.source_record FOR EACH ROW
  WHEN (NEW.original ? 'public_capacity') EXECUTE FUNCTION core.guard_capacity_document();

CREATE OR REPLACE VIEW api.entity_attribute WITH (security_barrier=true) AS
WITH admitted AS MATERIALIZED (SELECT dataset,id,canonical_id FROM core.entity_member), documents AS MATERIALIZED (SELECT dataset,id FROM api.source)
SELECT a.dataset::text,core.attribute_reference(a.entity_id,a.attribute,a.series,a.source_id,a.locator) AS id,e.canonical_id AS entity_id,a.attribute,a.series,a.revision,a.value,a.source_id,a.locator,
    a.classification::text,a.methodology,a.recorded_at,(a.position=1 AND (a.attribute NOT IN ('name','type') OR e.canonical_id=e.id)) AS is_current,
    api.render_tokens(reg.contents->'attribute'->a.attribute,jsonb_build_object('value',a.value)) AS statement,reg.version AS statement_version,NULL::text AS institution_name
FROM core.ranked_attributes a CROSS JOIN api.claim_templates reg JOIN admitted e ON (e.dataset,e.id)=(a.dataset::text,a.entity_id)
JOIN documents d ON (d.dataset,d.id)=(a.dataset::text,a.source_id)
JOIN core.source_record s ON (s.dataset,s.id)=(a.dataset,a.source_id)
JOIN core.admitted_terms t ON t.terms_key=s.terms_key
WHERE a.reviewed AND (a.attribute IN ('name','type','registration_detail') OR
  ((t.policy->'display_attributes') ? a.attribute AND (a.attribute<>'stated_mission' OR EXISTS(
    SELECT FROM api.objective_source_entry o WHERE (o.entity_id,o.source_id,o.quotation)=(a.entity_id,a.source_id,a.value)))))
  AND (a.attribute<>'leadership_role' OR NOT EXISTS(SELECT FROM core.entity p WHERE
      (p.dataset,p.id)=(a.dataset,a.entity_id) AND p.kind='person'))
UNION ALL
SELECT c.dataset,c.id,c.entity_id,'leadership_role',c.institution_id::text,c.revision,c.role,c.source_id,c.locator,
       'documented','1',a.recorded_at,true,
       api.render_tokens(reg.contents->'attribute'->'leadership_role',jsonb_build_object('value',c.role)),
       reg.version,c.institution_name
FROM api.person_capacity c JOIN core.entity_attribute a ON (a.dataset::text,a.entity_id,a.source_id,a.locator)=(c.dataset,c.entity_id,c.source_id,c.locator)
    AND a.attribute='leadership_role' AND a.series=c.institution_id::text AND a.revision=c.revision
CROSS JOIN api.claim_templates reg;

CREATE OR REPLACE VIEW api.suppression_notice WITH (security_barrier=true) AS
WITH scope AS MATERIALIZED (
    SELECT s.dataset,s.id FROM core.source_record s JOIN core.admitted_terms t USING(terms_key)
    WHERE s.record_cleared AND (t.policy->>'allow_display')::boolean AND s.dataset=CASE
        WHEN pg_has_role(current_user,'em_demo_reader','member') THEN 'synthetic'::core.dataset ELSE 'public_record'::core.dataset END
), targets AS (
    SELECT 'source' AS target_kind,d.id AS target_id,'record' AS notice,s.dataset,s.id AS source_id
    FROM core.suppressed_source d JOIN core.source_record s USING(dataset,id) WHERE d.show_notice
    UNION ALL SELECT 'assertion',a.id,'record',a.dataset,a.source_id FROM core.suppressed_assertion d
    JOIN core.assertion a USING(dataset,id) JOIN core.latest_assertion_review r ON (r.dataset,r.assertion_id)=(a.dataset,a.id)
    WHERE d.show_notice AND r.decision='accept'
    UNION ALL SELECT 'entity',e.id,'record',x.dataset,x.source_id FROM core.active_suppression d
    JOIN core.entity e ON (e.dataset,e.id)=(d.dataset,d.target_id)
    JOIN core.entity_source x ON (x.dataset,x.entity_id)=(e.dataset,e.id) WHERE d.kind='entity' AND d.show_notice AND e.publishable
    UNION ALL SELECT 'entity',a.entity_id,'attribute',a.dataset,a.source_id FROM core.suppressed_attribute a WHERE a.show_notice
    UNION ALL SELECT 'source',a.source_id,'attribute',a.dataset,a.source_id FROM core.suppressed_attribute a WHERE a.show_notice
)
SELECT t.target_kind,t.target_id,t.notice FROM targets t LEFT JOIN scope s ON (s.dataset,s.id)=(t.dataset,t.source_id)
WHERE NOT EXISTS (
    SELECT FROM core.entity p WHERE p.dataset=t.dataset AND p.kind='person' AND (
        (t.target_kind='entity' AND t.target_id=p.id)
        OR (t.target_kind='assertion' AND EXISTS(SELECT FROM core.assertion a
           WHERE (a.dataset,a.id)=(p.dataset,t.target_id) AND p.id IN(a.subject,a.object)))
        OR (t.target_kind='source' AND EXISTS(SELECT FROM core.person_documents d
           WHERE (d.dataset,d.person_id,d.source_id)=(p.dataset,p.id,t.target_id)))
    ) AND NOT EXISTS(SELECT FROM core.person_capacity c WHERE (c.dataset,c.entity_id)=(p.dataset,p.id)))
GROUP BY t.dataset,t.target_kind,t.target_id,t.notice HAVING bool_and(s.id IS NOT NULL);
