-- Only the authored synthetic intake is open. A real publisher requires its
-- own field map, terms review and the outstanding individual-import decision.
CREATE TABLE core.participant_line (
    dataset core.dataset NOT NULL CHECK(dataset='synthetic'), source_id uuid NOT NULL,
    line_no integer NOT NULL CHECK(line_no>0), committee_id uuid NOT NULL,
    filed_day date NOT NULL, role text NOT NULL CHECK(role IN
       ('treasurer','custodian','address','bank','expenditure_payee','disbursement_payee','contributor')),
    key_version integer, private_code bytea, organization_id uuid,
    amount numeric, currency text,
    PRIMARY KEY(dataset,source_id,line_no),
    FOREIGN KEY(dataset,source_id) REFERENCES core.source_record,
    FOREIGN KEY(dataset,committee_id) REFERENCES core.entity,
    FOREIGN KEY(dataset,organization_id) REFERENCES core.entity,
    CHECK((private_code IS NOT NULL AND octet_length(private_code)=32 AND key_version IS NOT NULL AND key_version>0 AND organization_id IS NULL) OR
          (private_code IS NULL AND key_version IS NULL AND organization_id IS NOT NULL AND role IN ('bank','expenditure_payee','disbursement_payee'))),
    CHECK((role='contributor' AND currency IS NOT NULL AND currency ~ '^[A-Z]{3}$' AND amount IS NOT NULL AND amount>'-Infinity' AND amount<'Infinity')
      OR (role<>'contributor' AND amount IS NULL AND currency IS NULL))
);
CREATE INDEX participant_committee ON core.participant_line(dataset,committee_id,filed_day);
CREATE INDEX participant_overlap ON core.participant_line(dataset,role,key_version,private_code);
CREATE TRIGGER retain_participant_line BEFORE UPDATE OR DELETE ON core.participant_line FOR EACH ROW EXECUTE FUNCTION core.immutable();

CREATE TABLE core.organization_identifier_line (
    dataset core.dataset NOT NULL CHECK(dataset='synthetic'), source_id uuid NOT NULL,
    line_no integer NOT NULL CHECK(line_no>0), organization_id uuid NOT NULL,namespace text NOT NULL,identifier text NOT NULL,
    PRIMARY KEY(dataset,source_id,line_no), FOREIGN KEY(dataset,source_id) REFERENCES core.source_record,
    FOREIGN KEY(dataset,organization_id) REFERENCES core.entity,
    CHECK((namespace='FEC committee ID' AND identifier ~ '^C[0-9]{8}$') OR
          (namespace='FEC candidate ID' AND identifier ~ '^[HSP][A-Z0-9]{8}$') OR
          (namespace='IRS EIN' AND identifier ~ '^[0-9]{9}$') OR
          (namespace='SEC CIK' AND identifier ~ '^[0-9]{10}$') OR
          (namespace ~ '^State registration:[A-Z]{2}$' AND identifier ~ '^[A-Z0-9][A-Z0-9-]{0,39}$'))
);
CREATE TRIGGER retain_identifier_line BEFORE UPDATE OR DELETE ON core.organization_identifier_line FOR EACH ROW EXECUTE FUNCTION core.immutable();

-- Supersession precedes publication checks. Withholding the newer filing
-- must never restore its earlier private participant counts.
CREATE VIEW core.participant_filing AS
SELECT d.dataset,d.id FROM api.source d WHERE d.dataset='synthetic' AND NOT EXISTS (
    SELECT FROM core.source_record original JOIN core.source_record newer
      ON (newer.dataset,newer.publisher,newer.source_key)=(original.dataset,original.publisher,original.source_key)
      AND newer.version>original.version WHERE (original.dataset::text,original.id)=(d.dataset,d.id));

CREATE OR REPLACE VIEW api.entity_identifier WITH (security_barrier=true) AS
SELECT * FROM (
WITH members AS MATERIALIZED (SELECT dataset,id,canonical_id FROM core.entity_member),
     documents AS MATERIALIZED (SELECT dataset,id,publisher,retrieved_at,version FROM api.source),
     fields AS MATERIALIZED (SELECT source_id,field,value FROM api.filing_field WHERE field IN ('CMTE_ID','EIN'))
SELECT DISTINCT ON (x.dataset,m.canonical_id,x.namespace,x.identifier)
    m.dataset,m.canonical_id AS entity_id,x.namespace,x.identifier,s.id AS source_id
FROM core.external_id x JOIN members m ON (m.dataset,m.id)=(x.dataset::text,x.entity_id)
JOIN core.entity_source link ON (link.dataset,link.entity_id)=(x.dataset,x.entity_id)
JOIN documents s ON (s.dataset,s.id)=(link.dataset::text,link.source_id)
JOIN fields f ON f.source_id=s.id AND f.value=x.identifier
WHERE (x.namespace='FEC committee ID' AND s.publisher='Federal Election Commission'
       AND f.field='CMTE_ID' AND x.identifier ~ '^C[0-9]{8}$')
   OR (x.namespace='IRS EIN' AND s.publisher='Internal Revenue Service'
       AND f.field='EIN' AND x.identifier ~ '^[0-9]{9}$')
ORDER BY x.dataset,m.canonical_id,x.namespace,x.identifier,s.retrieved_at DESC,s.version DESC,s.id
) original_identifiers
UNION ALL
SELECT DISTINCT e.dataset,e.id,l.namespace,l.identifier,l.source_id
FROM core.organization_identifier_line l JOIN core.participant_filing f ON (f.dataset,f.id)=(l.dataset::text,l.source_id)
JOIN api.entity e ON (e.dataset,e.id)=(f.dataset,l.organization_id) AND e.kind='organization';
GRANT SELECT ON api.entity_identifier TO em_reader,em_demo_reader;

CREATE VIEW core.visible_participant_line WITH (security_barrier=true) AS
WITH committees AS MATERIALIZED (SELECT id,name FROM api.organization_class WHERE org_class='committee'),
organizations AS MATERIALIZED (SELECT id,name FROM api.entity WHERE kind='organization'),
documents AS MATERIALIZED (SELECT * FROM core.participant_filing)
SELECT p.*,c.name committee_name,o.name organization_name FROM core.participant_line p
JOIN documents f ON (f.dataset,f.id)=(p.dataset::text,p.source_id)
JOIN committees c ON c.id=p.committee_id LEFT JOIN organizations o ON o.id=p.organization_id
WHERE p.organization_id IS NULL OR o.id IS NOT NULL;

-- The source locator can be followed without exposing the grouping code.
CREATE VIEW api.participant_locator WITH (security_barrier=true) AS
SELECT source_id,line_no,committee_id,committee_name,filed_day,role,organization_id,organization_name,amount,currency
FROM core.visible_participant_line;
CREATE VIEW api.identifier_locator WITH (security_barrier=true) AS
SELECT f.dataset,l.source_id,l.line_no,e.id entity_id,e.name,l.namespace,l.identifier
FROM core.organization_identifier_line l JOIN core.participant_filing f ON (f.dataset,f.id)=(l.dataset::text,l.source_id)
JOIN api.entity e ON (e.dataset,e.id)=(f.dataset,l.organization_id) AND e.kind='organization';
CREATE OR REPLACE VIEW api.publication_fact WITH (security_barrier=true) AS
SELECT s.dataset,s.id source_id,'source'::text fact_key,s.source_key locator FROM api.source s
UNION ALL SELECT a.dataset,a.source_id,'assertion/'||a.id,a.locator FROM api.relationship a
UNION ALL SELECT e.dataset,e.source_id,'attribute/'||e.id,e.locator FROM api.entity_attribute e
UNION ALL SELECT dataset,source_id,fact_key,locator FROM api.typed_disclosure_entry
UNION ALL SELECT dataset::text,source_id,'participant/'||line_no,'participant-line-'||line_no FROM core.visible_participant_line
UNION ALL SELECT dataset,source_id,'identifier/'||line_no,'participant-line-'||line_no FROM api.identifier_locator;
GRANT SELECT ON api.identifier_locator,api.participant_locator TO em_reader,em_demo_reader;

CREATE VIEW api.infrastructure_item WITH (security_barrier=true) AS
WITH lines AS MATERIALIZED (SELECT * FROM core.visible_participant_line WHERE role<>'contributor'),
items AS (SELECT role,organization_id,organization_name,key_version,private_code,
  count(DISTINCT committee_id) served,
  jsonb_agg(jsonb_build_object('committee',committee_id,'name',committee_name,'day',filed_day,
    'source_id',source_id,'line',line_no) ORDER BY committee_id,source_id,line_no) records
  FROM lines GROUP BY role,organization_id,organization_name,key_version,private_code)
SELECT role,organization_id,organization_name,served,records FROM items;
GRANT SELECT ON api.infrastructure_item TO em_reader,em_demo_reader;

-- Pairing is performed only inside this view. Reader-visible rows contain
-- filing locators, counts and amounts, never the HMAC or its key version.
CREATE VIEW api.contributor_receipts WITH (security_barrier=true) AS
WITH lines AS MATERIALIZED (SELECT * FROM core.visible_participant_line WHERE role='contributor')
SELECT jsonb_agg(jsonb_build_object('committee',committee_id,'name',committee_name,'day',filed_day,
    'source_id',source_id,'line',line_no,'amount',amount::text,'currency',currency)
    ORDER BY committee_id,filed_day,source_id,line_no) records
FROM lines GROUP BY key_version,private_code;
GRANT SELECT ON api.contributor_receipts TO em_reader,em_demo_reader;

ALTER VIEW api.data_version SET SCHEMA core;
ALTER VIEW core.data_version RENAME TO before_participants_version;
REVOKE SELECT ON core.before_participants_version FROM em_reader,em_demo_reader;
CREATE VIEW api.data_version WITH (security_barrier=true) AS
WITH documents AS MATERIALIZED (SELECT * FROM core.participant_filing), inputs AS (
 SELECT l.dataset::text dataset,1 kind,l.source_id,l.line_no,to_jsonb(l) record FROM core.participant_line l JOIN documents f
    ON (f.dataset,f.id)=(l.dataset::text,l.source_id)
 UNION ALL SELECT l.dataset::text,2,l.source_id,l.line_no,to_jsonb(l) FROM core.organization_identifier_line l JOIN documents f
    ON (f.dataset,f.id)=(l.dataset::text,l.source_id)
)
SELECT v.dataset,'em1-'||left(core.document_content_digest(jsonb_build_array(v.data_version,
 (SELECT jsonb_agg(record ORDER BY kind,source_id,line_no) FROM inputs WHERE dataset=v.dataset))),24) data_version,
 v.methodology_version FROM core.before_participants_version v;
GRANT SELECT ON api.data_version TO em_reader,em_demo_reader;

CREATE FUNCTION api.infrastructure_in_period(date_from date,date_to date)
RETURNS TABLE(role text,participant uuid,participant_name text,overall_count bigint,
              committee_count bigint,committee_ids uuid[],evidence jsonb)
LANGUAGE sql STABLE AS $$
SELECT i.role,i.organization_id,i.organization_name,i.served,
 count(DISTINCT l.committee),array_agg(DISTINCT l.committee ORDER BY l.committee),
 jsonb_agg(to_jsonb(l) ORDER BY l.committee,l.source_id,l.line)
FROM api.infrastructure_item i
CROSS JOIN LATERAL jsonb_to_recordset(i.records) l(committee uuid,name text,day date,source_id uuid,line integer)
WHERE (date_from IS NULL OR l.day>=date_from) AND (date_to IS NULL OR l.day<=date_to)
GROUP BY i.role,i.organization_id,i.organization_name,i.served,i.records
$$;
GRANT EXECUTE ON FUNCTION api.infrastructure_in_period(date,date) TO em_reader,em_demo_reader;

CREATE FUNCTION api.contributor_comparison(targets uuid[],date_from date,date_to date)
RETURNS TABLE(contributor bigint,overlap_count bigint,committee_id uuid,currency text,amount numeric,
 share numeric,evidence jsonb)
LANGUAGE sql STABLE AS $$
WITH scoped AS MATERIALIZED (
 SELECT i.records AS person,l.* FROM api.contributor_receipts i
 CROSS JOIN LATERAL jsonb_to_recordset(i.records) l(committee uuid,day date,source_id uuid,line integer,amount numeric,currency text)
 WHERE cardinality(targets) BETWEEN 1 AND 2 AND l.committee=ANY(targets)
 AND (date_from IS NULL OR l.day>=date_from) AND (date_to IS NULL OR l.day<=date_to)
), totals AS (
 SELECT committee,currency,sum(amount) total,bool_and(amount>=0) nonnegative FROM scoped GROUP BY committee,currency
), paired AS (
 SELECT person,min(source_id::text||'/'||lpad(line::text,10,'0')) first_line FROM scoped GROUP BY person
 HAVING count(DISTINCT committee)=(SELECT count(DISTINCT id) FROM unnest(targets) id)
), ranked AS (
 SELECT person, row_number() OVER(ORDER BY first_line) n,count(*) OVER() overlap FROM paired
)
SELECT r.n,r.overlap,l.committee,l.currency,sum(l.amount),
 CASE WHEN t.total>0 AND t.nonnegative THEN round(100*sum(l.amount)/t.total,4) END,
 jsonb_agg(jsonb_build_object('source_id',l.source_id,'line',l.line) ORDER BY l.source_id,l.line)
FROM scoped l JOIN ranked r USING(person) JOIN totals t USING(committee,currency)
GROUP BY r.n,r.overlap,l.committee,l.currency,t.total,t.nonnegative
ORDER BY l.committee,l.currency,sum(l.amount) DESC,r.n
$$;
GRANT EXECUTE ON FUNCTION api.contributor_comparison(uuid[],date,date) TO em_reader,em_demo_reader;

CREATE OR REPLACE FUNCTION api.organization_comparison(targets uuid[], category text, date_from date, date_to date,
    place_key text, role_key text)
RETURNS TABLE(entity_id uuid,entity_name text,org_class text,jurisdiction text, fact text, unit text,
    value text, population bigint, placement numeric, quartiles numeric[], evidence jsonb)
LANGUAGE sql STABLE AS $$
WITH attrs AS MATERIALIZED (
    SELECT entity_id,CASE WHEN split_part(series,'/',1) IN ('candidate_supported','candidate_opposed')
      THEN split_part(series,'/',1) ELSE series END series,value,source_id,id,locator FROM api.entity_attribute
    WHERE attribute='registration_detail' AND classification='documented' AND is_current
), committee_ids AS MATERIALIZED (
    SELECT DISTINCT entity_id FROM api.entity_identifier WHERE namespace='FEC committee ID'
), entities AS MATERIALIZED (
    SELECT e.id,e.name,e.name_source_id,e.name_attribute_id,
      coalesce(c.value,CASE WHEN i.entity_id IS NOT NULL THEN 'committee' ELSE 'organization' END) AS kind,
      coalesce(j.value,'') jurisdiction
    FROM api.entity e LEFT JOIN committee_ids i ON i.entity_id=e.id LEFT JOIN attrs c ON c.entity_id=e.id AND c.series='organization_class'
    LEFT JOIN attrs j ON j.entity_id=e.id AND j.series='jurisdiction'
    WHERE e.kind='organization'
), transfers AS MATERIALIZED (
    SELECT * FROM api.scoped_org_transfers(category,date_from,date_to,place_key,role_key)
), rows AS (
    SELECT payer id,'spending'::text fact,currency unit,CASE WHEN bool_and(amount IS NOT NULL) THEN sum(amount) END val,
        jsonb_agg(jsonb_build_object('source_id',source_id,'assertion_id',assertion_id) ORDER BY assertion_id) evidence
    FROM transfers GROUP BY payer,currency
    UNION ALL
    SELECT payee,'receipts',currency,CASE WHEN bool_and(amount IS NOT NULL) THEN sum(amount) END,
        jsonb_agg(jsonb_build_object('source_id',source_id,'assertion_id',assertion_id) ORDER BY assertion_id)
    FROM transfers GROUP BY payee,currency
), donors AS (
    SELECT payee,payer,currency,sum(amount) subtotal,bool_and(amount IS NOT NULL) complete,
      bool_and(amount>=0) nonnegative FROM transfers GROUP BY payee,payer,currency
), top_source AS (
    SELECT payee,currency, CASE WHEN bool_and(complete AND nonnegative) AND sum(subtotal)>0
        AND bool_and(payer IS NOT NULL AND payer IN (SELECT id FROM entities)) THEN round(max(subtotal)*100/sum(subtotal),4) END value
    FROM donors GROUP BY payee,currency
), starts AS (
    SELECT DISTINCT ON (payer) payer,booked_on,source_id,assertion_id FROM transfers
    WHERE booked_on IS NOT NULL ORDER BY payer,booked_on,assertion_id
), trace AS MATERIALIZED (
    SELECT * FROM api.committee_receipt_trace(ARRAY(SELECT id FROM entities WHERE kind='committee'),category,date_from,date_to,place_key,role_key)
), numeric_rows AS (
    SELECT * FROM rows
    UNION ALL SELECT org.id,'shared_infrastructure','items',count(*) FILTER (WHERE item.committee_count>1)::numeric,
      jsonb_agg(cites.records) FROM api.infrastructure_in_period(date_from,date_to) item
      CROSS JOIN LATERAL unnest(item.committee_ids) org(id)
      CROSS JOIN LATERAL (SELECT jsonb_agg(jsonb_build_object('source_id',l.source_id,'source_anchor','participant-line-'||l.line)) records
         FROM jsonb_to_recordset(item.evidence) l(committee uuid,source_id uuid,line integer)) cites
      WHERE ((category IS NULL AND place_key IS NULL AND role_key IS NULL) OR EXISTS
         (SELECT FROM transfers t WHERE org.id IN(t.payer,t.payee))) GROUP BY org.id
    UNION ALL SELECT t.root,'committee_layers',t.currency,(max(t.step)-1)::numeric,
        jsonb_agg(t.evidence) FROM trace t
      WHERE t.terminal='source' GROUP BY t.root,t.currency
    UNION ALL SELECT t.payee,'top_source_share',t.currency,t.value,r.evidence
      FROM top_source t JOIN rows r ON r.id=t.payee AND r.fact='receipts' AND r.unit=t.currency
    UNION ALL SELECT f.entity_id,'age_at_first_spending','days',(s.booked_on-f.value::date)::numeric,
      jsonb_build_array(jsonb_build_object('source_id',s.source_id,'assertion_id',s.assertion_id),
                        jsonb_build_object('source_id',f.source_id,'attribute_id',f.id))
    FROM attrs f JOIN starts s ON s.payer=f.entity_id WHERE f.series='formation' AND f.value ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
), measured AS (
    SELECT n.*, e.kind,e.jurisdiction FROM numeric_rows n JOIN entities e USING(id) WHERE n.val IS NOT NULL AND (n.fact NOT IN ('age_at_first_spending','committee_layers') OR e.kind='committee')
), distributions AS (
    SELECT kind,jurisdiction,fact,unit,count(*) n,percentile_disc(ARRAY[0,.25,.5,.75,1]::float8[]) WITHIN GROUP (ORDER BY val) points
    FROM measured WHERE jurisdiction<>'' GROUP BY kind,jurisdiction,fact,unit
), scored AS (
    SELECT m.*,cume_dist() OVER(PARTITION BY kind,jurisdiction,fact,unit ORDER BY val)::numeric position FROM measured m
), combined AS (
    SELECT n.id,n.fact,n.unit,n.val::text value,coalesce(d.n,0) n,n.position,d.points,n.evidence
    FROM scored n LEFT JOIN distributions d USING(kind,jurisdiction,fact,unit) WHERE n.id=ANY(targets)
    UNION ALL SELECT e.id,'name','',e.name,0,NULL,NULL,jsonb_build_array(jsonb_build_object('source_id',e.name_source_id,'attribute_id',e.name_attribute_id))
      FROM entities e WHERE e.id=ANY(targets)
    UNION ALL SELECT f.entity_id,f.series,'',f.value,0,NULL,NULL,jsonb_build_array(jsonb_build_object('source_id',f.source_id,'attribute_id',f.id))
      FROM attrs f WHERE f.entity_id=ANY(targets) AND f.series IN ('formation','scheduled_election','report_due','donor_disclosure','candidate_supported','candidate_opposed','organization_class','jurisdiction')
    UNION ALL SELECT o.entity_id,'objective','',coalesce(o.quotation,o.code||' · '||o.label),0,NULL,NULL,
      jsonb_build_array(jsonb_build_object('source_id',o.source_id,'objective_ordinal',o.ordinal::text))
      FROM api.stated_objective o WHERE o.entity_id=ANY(targets) AND o.form IN ('quotation','code')
    UNION ALL SELECT s.payer,'first_spending','',s.booked_on::text,0,NULL,NULL,
      jsonb_build_array(jsonb_build_object('source_id',s.source_id,'assertion_id',s.assertion_id)) FROM starts s WHERE s.payer=ANY(targets)
    UNION ALL SELECT r.payee,'first_receipt','',r.booked_on::text,0,NULL,NULL,
      jsonb_build_array(jsonb_build_object('source_id',r.source_id,'assertion_id',r.assertion_id))
      FROM (SELECT DISTINCT ON(payee) payee,booked_on,source_id,assertion_id FROM transfers
            WHERE payee=ANY(targets) AND booked_on IS NOT NULL ORDER BY payee,booked_on,assertion_id) r
)
SELECT e.id,e.name,e.kind,e.jurisdiction,c.fact,c.unit,c.value,c.n,c.position,c.points,c.evidence
FROM combined c JOIN entities e ON e.id=c.id ORDER BY e.id,c.fact,c.unit,c.value
$$;
