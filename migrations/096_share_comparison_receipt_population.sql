-- Reuse the admitted receipts and donor groups already needed for comparisons.
CREATE OR REPLACE FUNCTION api.organization_comparison(targets uuid[], category text, date_from date, date_to date,
    place_key text, role_key text)
RETURNS TABLE(entity_id uuid,entity_name text,org_class text,jurisdiction text, fact text, unit text,
    value text, population bigint, placement numeric, quartiles numeric[], evidence jsonb)
LANGUAGE sql STABLE AS $$
WITH RECURSIVE attrs AS MATERIALIZED (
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
), committee_classes AS MATERIALIZED (
    SELECT id,org_class FROM api.organization_class
), donors AS MATERIALIZED (
    SELECT payee,payer,currency,sum(amount) subtotal,bool_and(amount IS NOT NULL) complete,
      bool_and(amount>=0) nonnegative,
      jsonb_agg(jsonb_build_object('assertion_id',assertion_id,'source_id',source_id) ORDER BY assertion_id)
        FILTER (WHERE payee IN (SELECT id FROM committee_classes WHERE org_class='committee')) AS trace_evidence
    FROM transfers GROUP BY payee,payer,currency
), top_source AS (
    SELECT payee,currency, CASE WHEN bool_and(complete AND nonnegative) AND sum(subtotal)>0
        AND bool_and(payer IS NOT NULL AND payer IN (SELECT id FROM entities)) THEN round(max(subtotal)*100/sum(subtotal),4) END value
    FROM donors GROUP BY payee,currency
), starts AS (
    SELECT DISTINCT ON (payer) payer,booked_on,source_id,assertion_id FROM transfers
    WHERE booked_on IS NOT NULL ORDER BY payer,booked_on,assertion_id
), trace_links AS MATERIALIZED (
    SELECT ranked.payee,ranked.payer,ranked.currency,ranked.trace_evidence AS evidence,ranked.org_class
    FROM (
      SELECT d.payee,d.payer,d.currency,d.trace_evidence,payer.org_class,
        row_number() OVER(PARTITION BY d.payee,d.currency ORDER BY d.payer NULLS LAST) AS payer_order
      FROM donors d JOIN committee_classes recipient ON recipient.id=d.payee AND recipient.org_class='committee'
      LEFT JOIN committee_classes payer ON payer.id=d.payer
      WHERE d.trace_evidence IS NOT NULL
    ) ranked
    WHERE ranked.payer_order<=8
), receipt_paths AS (
    SELECT l.payee root,1 step,l.payer,l.currency,l.evidence,
      ARRAY[l.payee,l.payer] visited,l.org_class,l.payer=l.payee cycle
    FROM trace_links l
    WHERE l.payee IN (SELECT id FROM entities WHERE kind='committee')
    UNION ALL
    SELECT p.root,p.step+1,l.payer,l.currency,l.evidence,
      p.visited||l.payer,l.org_class,l.payer=ANY(p.visited)
    FROM receipt_paths p JOIN trace_links l ON (l.payee,l.currency)=(p.payer,p.currency)
    WHERE NOT p.cycle AND p.step<3 AND p.org_class='committee'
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
        jsonb_agg(t.evidence ORDER BY t.step,t.visited) FROM receipt_paths t
      WHERE NOT t.cycle AND t.org_class NOT IN ('organization','committee') GROUP BY t.root,t.currency
    UNION ALL SELECT t.payee,'top_source_share',t.currency,t.value,r.evidence
      FROM top_source t JOIN rows r ON r.id=t.payee AND r.fact='receipts' AND r.unit=t.currency
    UNION ALL SELECT f.entity_id,'age_at_first_spending','days',(s.booked_on-f.value::date)::numeric,
      jsonb_build_array(jsonb_build_object('source_id',s.source_id,'assertion_id',s.assertion_id),
                        jsonb_build_object('source_id',f.source_id,'attribute_id',f.id))
    FROM attrs f JOIN starts s ON s.payer=f.entity_id WHERE f.series='formation' AND f.value ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
), measured AS MATERIALIZED (
    SELECT n.*, e.kind,e.jurisdiction,row_number() OVER () AS measurement
    FROM numeric_rows n JOIN entities e USING(id)
    WHERE n.val IS NOT NULL AND (n.fact NOT IN ('age_at_first_spending','committee_layers') OR e.kind='committee')
), distributions AS (
    SELECT kind,jurisdiction,fact,unit,count(*) n,percentile_disc(ARRAY[0,.25,.5,.75,1]::float8[]) WITHIN GROUP (ORDER BY val) points
    FROM measured WHERE jurisdiction<>'' GROUP BY kind,jurisdiction,fact,unit
), scored AS (
    SELECT m.measurement,m.id,m.fact,m.unit,m.val,m.kind,m.jurisdiction,
      cume_dist() OVER(PARTITION BY kind,jurisdiction,fact,unit ORDER BY val)::numeric position FROM measured m
), combined AS (
    SELECT n.id,n.fact,n.unit,n.val::text value,coalesce(d.n,0) n,n.position,d.points,m.evidence
    FROM scored n JOIN measured m USING(measurement)
    LEFT JOIN distributions d ON (d.kind,d.jurisdiction,d.fact,d.unit)=(n.kind,n.jurisdiction,n.fact,n.unit)
    WHERE n.id=ANY(targets)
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
