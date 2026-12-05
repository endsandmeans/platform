-- A release receipt is an independently recorded event. Retrieval and review
-- timestamps alone cannot establish the first time a reader could see a fact.
CREATE TABLE core.filing_clock (
    dataset core.dataset NOT NULL, source_id uuid NOT NULL,
    publisher_filed_at timestamptz NOT NULL, locator text NOT NULL CHECK (btrim(locator)<>''),
    PRIMARY KEY(dataset,source_id), FOREIGN KEY(dataset,source_id) REFERENCES core.source_record
);
CREATE TABLE core.fact_release (
    dataset core.dataset NOT NULL, source_id uuid NOT NULL, fact_key text NOT NULL CHECK (btrim(fact_key)<>''),
    first_published_at timestamptz NOT NULL DEFAULT transaction_timestamp(),
    PRIMARY KEY(dataset,source_id,fact_key), FOREIGN KEY(dataset,source_id) REFERENCES core.source_record
);
CREATE TRIGGER retain_filing_clock BEFORE UPDATE OR DELETE ON core.filing_clock FOR EACH ROW EXECUTE FUNCTION core.immutable();
CREATE TRIGGER retain_fact_release BEFORE UPDATE OR DELETE ON core.fact_release FOR EACH ROW EXECUTE FUNCTION core.immutable();
CREATE TABLE core.disclosure_reference (
    dataset core.dataset NOT NULL, earlier_assertion uuid NOT NULL, later_assertion uuid NOT NULL,
    source_id uuid NOT NULL, locator text NOT NULL CHECK (btrim(locator)<>''),
    PRIMARY KEY(dataset,earlier_assertion,later_assertion),
    FOREIGN KEY(dataset,earlier_assertion) REFERENCES core.assertion,
    FOREIGN KEY(dataset,later_assertion) REFERENCES core.assertion,
    FOREIGN KEY(dataset,source_id) REFERENCES core.source_record,
    CHECK(earlier_assertion<>later_assertion)
);
CREATE TRIGGER retain_disclosure_reference BEFORE UPDATE OR DELETE ON core.disclosure_reference FOR EACH ROW EXECUTE FUNCTION core.immutable();

CREATE VIEW api.filing_clock WITH (security_barrier=true) AS
SELECT s.dataset,s.id source_id,s.filing_period,f.publisher_filed_at,f.locator,
       r.first_published_at
FROM api.source s LEFT JOIN core.filing_clock f ON (f.dataset::text,f.source_id)=(s.dataset,s.id)
LEFT JOIN core.fact_release r ON (r.dataset::text,r.source_id,r.fact_key)=(s.dataset,s.id,'source');

-- A current eligible family is required even for its earlier versions.
-- Terms, challenges, private source withdrawal and endpoint restrictions
-- are applied before an earlier amount can reach a historical total.
CREATE VIEW api.disclosure_transfer WITH (security_barrier=true) AS
WITH approved AS MATERIALIZED (
    SELECT dataset,id,claim_key FROM api.relationship WHERE classification='documented' AND NOT challenged
), transfer_keys AS MATERIALIZED (SELECT assertion_id,namespace,transaction_key FROM api.transfer),
current_lines AS MATERIALIZED (
    SELECT r.dataset,r.claim_key,t.namespace,t.transaction_key FROM approved r
    JOIN transfer_keys t ON t.assertion_id=r.id
), endpoints AS MATERIALIZED (SELECT id,dataset FROM api.entity WHERE kind IN ('organization','undisclosed_source','person')),
documents AS MATERIALIZED (SELECT * FROM api.filing_clock)
SELECT d.dataset,a.subject payer,a.object payee,a.id assertion_id,a.claim_key,a.revision,a.source_id,a.locator,t.amount,t.currency,
    d.publisher_filed_at,d.filing_period,p.first_published_at
FROM current_lines c JOIN core.assertion a ON (a.dataset::text,a.claim_key)=(c.dataset,c.claim_key)
JOIN core.transfer t ON (t.dataset,t.assertion_id)=(a.dataset,a.id) AND (t.namespace,t.transaction_key)=(c.namespace,c.transaction_key)
JOIN documents d ON (d.dataset,d.source_id)=(a.dataset::text,a.source_id)
JOIN core.latest_assertion_review v ON (v.dataset,v.assertion_id)=(a.dataset,a.id) AND v.decision='accept'
JOIN endpoints payer ON (payer.dataset,payer.id)=(d.dataset,a.subject)
JOIN endpoints payee ON (payee.dataset,payee.id)=(d.dataset,a.object)
LEFT JOIN core.fact_release p ON (p.dataset,p.source_id,p.fact_key)=(a.dataset,a.source_id,'assertion/'||a.id)
WHERE a.classification='documented' AND NOT EXISTS (SELECT FROM core.suppressed_assertion x WHERE (x.dataset,x.id)=(a.dataset,a.id))
AND NOT EXISTS (SELECT FROM core.citation x WHERE (x.dataset,x.assertion_id)=(a.dataset,a.id) AND
    (x.stance='challenges' OR NOT EXISTS (SELECT FROM documents ds WHERE (ds.dataset,ds.source_id)=(x.dataset::text,x.source_id))));

CREATE VIEW api.disclosure_attribute WITH (security_barrier=true) AS
SELECT a.dataset,a.entity_id,a.attribute,a.series,a.revision,a.value,a.id attribute_id,a.source_id,a.locator,a.is_current,
       d.publisher_filed_at,d.filing_period,p.first_published_at
FROM api.entity_attribute a JOIN api.filing_clock d ON (d.dataset,d.source_id)=(a.dataset,a.source_id)
LEFT JOIN core.fact_release p ON (p.dataset::text,p.source_id,p.fact_key)=(a.dataset,a.source_id,'attribute/'||a.id)
WHERE a.classification='documented';

CREATE VIEW api.disclosure_reference WITH (security_barrier=true) AS
WITH lines AS MATERIALIZED (SELECT * FROM api.disclosure_transfer)
SELECT e.payer entity_id,e.assertion_id earlier_assertion,l.assertion_id later_assertion,l.source_id,r.locator,
       l.publisher_filed_at,l.first_published_at,e.currency
FROM core.disclosure_reference r JOIN lines e ON (e.dataset,e.assertion_id)=(r.dataset::text,r.earlier_assertion)
JOIN lines l ON (l.dataset,l.assertion_id,l.source_id)=(e.dataset,r.later_assertion,r.source_id)
WHERE e.payer=l.payee AND e.currency=l.currency AND l.publisher_filed_at>e.publisher_filed_at;

CREATE FUNCTION api.fact_on_file(day date, filed timestamptz, filing_period text, released timestamptz)
RETURNS boolean LANGUAGE sql IMMUTABLE AS $$
SELECT released IS NOT NULL AND (released AT TIME ZONE 'UTC')::date<=day AND
   coalesce((filed AT TIME ZONE 'UTC')::date,api.period_end(filing_period))<=day
$$;
GRANT SELECT ON api.filing_clock,api.disclosure_transfer,api.disclosure_attribute,api.disclosure_reference TO em_reader,em_demo_reader;
GRANT EXECUTE ON FUNCTION api.fact_on_file(date,timestamptz,text,timestamptz) TO em_reader,em_demo_reader;

-- A release clock or explicit disclosure reference changes the reading edition.
ALTER VIEW api.data_version SET SCHEMA core;
ALTER VIEW core.data_version RENAME TO before_disclosure_version;
REVOKE SELECT ON core.before_disclosure_version FROM em_reader,em_demo_reader;
CREATE VIEW api.data_version WITH (security_barrier=true) AS
WITH docs AS MATERIALIZED (SELECT id,dataset FROM api.source), changes AS (
 SELECT d.dataset,'clock' kind,d.id,to_jsonb(f)-'dataset' record FROM docs d JOIN core.filing_clock f ON (f.dataset::text,f.source_id)=(d.dataset,d.id)
 UNION ALL SELECT d.dataset,'release',d.id,to_jsonb(r)-'dataset' FROM docs d JOIN core.fact_release r ON (r.dataset::text,r.source_id)=(d.dataset,d.id)
 UNION ALL SELECT d.dataset,'reference',d.id,to_jsonb(r)-'dataset' FROM docs d JOIN core.disclosure_reference r ON (r.dataset::text,r.source_id)=(d.dataset,d.id)
)
SELECT v.dataset,'em1-'||left(core.document_content_digest(jsonb_build_array(v.data_version,
  (SELECT jsonb_agg(record ORDER BY kind COLLATE "C",id,record) FROM changes WHERE dataset=v.dataset))),24) data_version,
  v.methodology_version FROM core.before_disclosure_version v;
GRANT SELECT ON api.data_version TO em_reader,em_demo_reader;

-- Derive the public fact keys from the reader projections, including their
-- rights, review and suppression rules. The private receipt contains no value.
CREATE VIEW api.typed_disclosure_entry WITH (security_barrier=true) AS
SELECT o.dataset,o.entity_id,o.source_id,'objective/'||o.ordinal fact_key,'objective' fact,o.locator,
  coalesce(o.quotation,o.code||' · '||o.label) value, true is_current FROM api.stated_objective o
UNION ALL SELECT e.dataset,e.entity_id,e.source_id,'event/'||e.ordinal,'official_event',e.locator,e.event_period||' · '||e.description,e.is_current FROM api.recorded_outcome e
UNION ALL SELECT b.dataset,b.beneficiary_id,b.source_id,'beneficiary/'||b.ordinal,'beneficiary',b.locator,b.statement,b.is_current FROM api.beneficiary_statement b
UNION ALL SELECT d.dataset,d.entity_id,d.source_id,'declaration/'||d.locator,'declaration',d.locator,d.declaration,true FROM api.campaign_declaration d;
GRANT SELECT ON api.typed_disclosure_entry TO em_reader,em_demo_reader;
CREATE VIEW api.typed_disclosure_clock WITH (security_barrier=true) AS
WITH entries AS MATERIALIZED (SELECT * FROM api.typed_disclosure_entry), clocks AS MATERIALIZED (SELECT * FROM api.filing_clock)
SELECT e.*,c.filing_period,c.publisher_filed_at,r.first_published_at
FROM entries e JOIN clocks c ON (c.dataset,c.source_id)=(e.dataset,e.source_id)
LEFT JOIN core.fact_release r ON (r.dataset::text,r.source_id,r.fact_key)=(e.dataset,e.source_id,e.fact_key);
GRANT SELECT ON api.typed_disclosure_clock TO em_reader,em_demo_reader;
CREATE VIEW api.publication_fact WITH (security_barrier=true) AS
SELECT s.dataset,s.id source_id,'source'::text fact_key,s.source_key locator FROM api.source s
UNION ALL SELECT a.dataset,a.source_id,'assertion/'||a.id,a.locator FROM api.relationship a
UNION ALL SELECT e.dataset,e.source_id,'attribute/'||e.id,e.locator FROM api.entity_attribute e
UNION ALL SELECT dataset,source_id,fact_key,locator FROM api.typed_disclosure_entry;
GRANT SELECT ON api.publication_fact TO em_reader,em_demo_reader;
CREATE VIEW api.fact_clock WITH (security_barrier=true) AS
SELECT f.dataset,f.source_id,f.fact_key,f.locator,c.publisher_filed_at,c.filing_period,r.first_published_at
FROM api.publication_fact f JOIN api.filing_clock c ON (c.dataset,c.source_id)=(f.dataset,f.source_id)
LEFT JOIN core.fact_release r ON (r.dataset::text,r.source_id,r.fact_key)=(f.dataset,f.source_id,f.fact_key);
GRANT SELECT ON api.fact_clock TO em_reader,em_demo_reader;

CREATE FUNCTION api.organization_disclosure(target uuid, chosen date)
RETURNS TABLE(snapshot text,fact text,unit text,value text,source_id uuid,locator text,filing_time text,site_time timestamptz)
LANGUAGE sql STABLE AS $$
WITH days(snapshot,cutoff) AS (VALUES ('chosen',chosen),('current',CURRENT_DATE)),
lines AS MATERIALIZED (SELECT * FROM api.disclosure_transfer WHERE payer=target OR payee=target),
versions AS (
    SELECT DISTINCT ON (d.snapshot,r.claim_key) d.snapshot,r.*
    FROM days d CROSS JOIN lines r
    WHERE d.snapshot='current' OR api.fact_on_file(d.cutoff,r.publisher_filed_at,r.filing_period,r.first_published_at)
    ORDER BY d.snapshot,r.claim_key,r.revision DESC
), attrs AS MATERIALIZED (
    SELECT * FROM api.disclosure_attribute WHERE entity_id=target
), chosen_attrs AS (
    SELECT DISTINCT ON (d.snapshot,a.attribute,a.series) d.snapshot,d.cutoff,a.*
    FROM days d CROSS JOIN attrs a WHERE (d.snapshot='current' AND a.is_current) OR
      (d.snapshot='chosen' AND api.fact_on_file(d.cutoff,a.publisher_filed_at,a.filing_period,a.first_published_at))
    ORDER BY d.snapshot,a.attribute,a.series,a.revision DESC
), deadlines AS (
    SELECT DISTINCT ON (snapshot) * FROM chosen_attrs WHERE attribute='registration_detail' AND split_part(series,'/',1)='report_due'
      AND value ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' AND value>=cutoff::text ORDER BY snapshot,value,source_id
), typed AS MATERIALIZED (
    SELECT * FROM api.typed_disclosure_clock WHERE entity_id=target
), facts AS (
    SELECT r.snapshot,dir.fact,r.currency,r.amount::text,r.source_id,r.locator,
       coalesce(to_char(r.publisher_filed_at AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS"Z"'),r.filing_period),r.first_published_at
    FROM versions r CROSS JOIN LATERAL (VALUES ('spending',r.payer),('receipts',r.payee)) dir(fact,subject)
    WHERE dir.subject=target
    UNION ALL
    SELECT a.snapshot,CASE WHEN a.attribute='registration_detail' THEN split_part(a.series,'/',1) ELSE a.attribute END,'',a.value,a.source_id,a.locator,
       coalesce(to_char(a.publisher_filed_at AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS"Z"'),a.filing_period),a.first_published_at
    FROM chosen_attrs a WHERE a.attribute<>'registration_detail' OR split_part(a.series,'/',1)<>'report_due'
    UNION ALL
    SELECT a.snapshot,'report_due','',a.value,a.source_id,a.locator,
       coalesce(to_char(a.publisher_filed_at AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS"Z"'),a.filing_period),a.first_published_at
    FROM deadlines a
    UNION ALL
    SELECT d.snapshot,e.fact,'',e.value,e.source_id,e.locator,
      coalesce(to_char(e.publisher_filed_at AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS"Z"'),e.filing_period),e.first_published_at
    FROM days d CROSS JOIN typed e WHERE e.is_current
    AND (d.snapshot='current' OR api.fact_on_file(d.cutoff,e.publisher_filed_at,e.filing_period,e.first_published_at))
)
SELECT * FROM facts ORDER BY 1,2,3,6
$$;
GRANT EXECUTE ON FUNCTION api.organization_disclosure(uuid,date) TO em_reader,em_demo_reader;
