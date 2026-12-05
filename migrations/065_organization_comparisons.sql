CREATE FUNCTION api.scoped_org_transfers(filter_category text, date_from date, date_to date, place_key text, role_key text)
RETURNS TABLE(assertion_id uuid,payer uuid,payee uuid,amount numeric,currency text,booked_on date,source_id uuid)
LANGUAGE sql STABLE AS $$
WITH eligible AS MATERIALIZED (SELECT assertion_id,payer,payee,amount,currency,booked_on FROM api.transfer),
claims AS MATERIALIZED (SELECT id,source_id FROM api.relationship r
    WHERE r.classification='documented' AND NOT r.challenged AND (filter_category IS NULL OR r.predicate=filter_category)
      AND api.matches_period(r.filter_start_period,r.filter_end_period,date_from,date_to)
      AND ((place_key IS NULL AND role_key IS NULL) OR EXISTS(SELECT FROM api.place p
          WHERE p.assertion_id=r.id AND api.matches_place(place_key,p.place_id,p.place) AND (role_key IS NULL OR p.role=role_key))))
SELECT t.*,c.source_id FROM eligible t JOIN claims c ON c.id=t.assertion_id
$$;
GRANT EXECUTE ON FUNCTION api.scoped_org_transfers(text,date,date,text,text) TO em_reader,em_demo_reader;

CREATE VIEW api.organization_class WITH (security_barrier=true) AS
SELECT e.id,e.name,coalesce(a.value,CASE WHEN i.entity_id IS NOT NULL THEN 'committee' ELSE 'organization' END) org_class
FROM api.entity e LEFT JOIN api.entity_attribute a ON a.entity_id=e.id AND a.attribute='registration_detail'
  AND a.series='organization_class' AND a.is_current AND a.classification='documented'
LEFT JOIN (SELECT DISTINCT entity_id FROM api.entity_identifier WHERE namespace='FEC committee ID') i ON i.entity_id=e.id
WHERE e.kind='organization';
GRANT SELECT ON api.organization_class TO em_reader,em_demo_reader;

-- Every hop compares one recipient's own receipts in its original currency.
-- A path never assigns downstream spending to an earlier payer.
CREATE FUNCTION api.committee_receipt_trace(targets uuid[],category text,date_from date,date_to date,place_key text,role_key text)
RETURNS TABLE(root uuid,step integer,payee uuid,recipient_name text,payer uuid,payer_name text,currency text,
  share numeric,terminal text,visited uuid[],evidence jsonb)
LANGUAGE sql STABLE AS $$
WITH RECURSIVE donors AS MATERIALIZED (
    SELECT payee,payer,currency,sum(amount) value,bool_and(amount IS NOT NULL AND amount>=0) complete,
      jsonb_agg(jsonb_build_object('assertion_id',assertion_id,'source_id',source_id) ORDER BY assertion_id) evidence
    FROM api.scoped_org_transfers(category,date_from,date_to,place_key,role_key) GROUP BY payee,payer,currency
), totals AS (
    SELECT payee,currency,sum(value) total,bool_and(complete) complete FROM donors GROUP BY payee,currency
), orgs AS MATERIALIZED (SELECT * FROM api.organization_class),
links AS MATERIALIZED (
    SELECT d.*, row_number() OVER (PARTITION BY d.payee,d.currency ORDER BY d.payer NULLS LAST) AS payer_order,a.name AS payer_name,a.org_class,b.name AS recipient_name,
      CASE WHEN t.complete AND t.total>0 THEN round(d.value*100/t.total,4) END share
    FROM donors d JOIN totals t USING(payee,currency) JOIN orgs b ON b.id=d.payee AND b.org_class='committee'
    LEFT JOIN orgs a ON a.id=d.payer
), walk AS (
    SELECT l.payee root,1 step,l.payee,l.recipient_name,l.payer,l.payer_name,l.currency,l.share,
      ARRAY[l.payee,l.payer] visited,l.evidence,l.org_class,l.payer=l.payee cycle
    FROM links l WHERE l.payee=ANY(targets) AND l.payer_order<=8
    UNION ALL
    SELECT w.root,w.step+1,l.payee,l.recipient_name,l.payer,l.payer_name,l.currency,l.share,
      w.visited||l.payer,l.evidence,l.org_class,l.payer=ANY(w.visited)
    FROM walk w JOIN links l ON l.payee=w.payer AND l.currency=w.currency
    WHERE NOT w.cycle AND w.step<3 AND w.org_class='committee' AND l.payer_order<=8
)
SELECT root,step,payee,recipient_name,payer,payer_name,currency,share,
  CASE WHEN cycle THEN 'cycle' WHEN org_class IS NULL THEN 'undisclosed'
       WHEN org_class='organization' THEN 'unclassified' WHEN org_class<>'committee' THEN 'source' WHEN step=3 THEN 'limit' ELSE 'committee' END,
  visited,evidence FROM walk ORDER BY root,currency,step,visited
$$;
GRANT EXECUTE ON FUNCTION api.committee_receipt_trace(uuid[],text,date,date,text,text) TO em_reader,em_demo_reader;

-- Same-scope numeric rows feed the shared strip, pair display and feeds.
CREATE FUNCTION api.organization_comparison(targets uuid[], category text, date_from date, date_to date,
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
GRANT EXECUTE ON FUNCTION api.organization_comparison(uuid[],text,date,date,text,text) TO em_reader,em_demo_reader;
