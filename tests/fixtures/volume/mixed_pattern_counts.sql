-- Count-only control for the unfiltered registered methods. Keep the same
-- current admission and qualifying populations, with no citation payloads.
WITH org AS MATERIALIZED (SELECT id,org_class FROM api.organization_class),
scoped AS MATERIALIZED (
    SELECT assertion_id,payer,payee,currency,amount,booked_on,source_id
    FROM api.documented_transfer_scope
), registration AS MATERIALIZED (
    SELECT entity_id,series,CASE WHEN pg_input_is_valid(value,'date') THEN value::date END AS day
    FROM api.entity_attribute
    WHERE attribute='registration_detail' AND series IN ('formation','scheduled_election')
      AND is_current AND classification='documented' AND value ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
), starts AS (
    SELECT s.payer,min(s.booked_on) AS day
    FROM scoped s JOIN registration r ON r.entity_id=s.payer AND r.series='formation'
    GROUP BY s.payer HAVING bool_and(s.booked_on IS NOT NULL)
), funding AS (
    SELECT t.payee,t.payer,t.currency,
        array_agg(t.booked_on) FILTER (WHERE t.amount>0 AND t.payer<>t.payee) AS days,
        sum(t.amount) AS amount,
        bool_and(t.amount IS NOT NULL AND t.amount>=0 AND o.id IS NOT NULL) AS complete
    FROM scoped t LEFT JOIN org o ON o.id=t.payer
    GROUP BY t.payee,t.payer,t.currency
), contributors AS MATERIALIZED (SELECT records FROM api.contributor_receipts),
persons AS (
    SELECT l.committee AS payee,l.currency,NULL::date[] AS days,sum(l.amount) AS amount,
        bool_and(l.amount IS NOT NULL AND l.amount>=0) AS complete
    FROM contributors i CROSS JOIN LATERAL jsonb_to_recordset(i.records)
        l(committee uuid,currency text,amount numeric)
    GROUP BY i.records,l.committee,l.currency
), donors AS MATERIALIZED (
    SELECT payee,currency,days,amount,complete FROM funding
    UNION ALL SELECT * FROM persons
), concentration AS MATERIALIZED (
    SELECT payee,currency,max(amount) AS largest,sum(amount) AS total
    FROM donors GROUP BY payee,currency HAVING bool_and(complete) AND sum(amount)>0
), donor_dates AS (
    SELECT s.payee,c.publisher_filed_at AS stamp
    FROM scoped s JOIN org o ON o.id=s.payer
    LEFT JOIN api.filing_clock c ON c.source_id=s.source_id
    WHERE EXISTS (SELECT FROM registration r WHERE r.entity_id=s.payee AND r.series='scheduled_election')
    UNION ALL
    SELECT p.committee_id,c.publisher_filed_at
    FROM api.participant_locator p LEFT JOIN api.filing_clock c ON c.source_id=p.source_id
    WHERE p.role='contributor'
      AND EXISTS (SELECT FROM registration r WHERE r.entity_id=p.committee_id AND r.series='scheduled_election')
), first_donors AS (
    SELECT payee,min(stamp) AS stamp FROM donor_dates
    GROUP BY payee HAVING bool_and(stamp IS NOT NULL)
), diagram AS MATERIALIZED (
    SELECT assertion_id,indicator,independent_expenditure,undisclosed_payer
    FROM api.transfer_diagram_entry
    WHERE indicator IN ('support','oppose') OR independent_expenditure OR undisclosed_payer
), expenditures AS MATERIALIZED (
    SELECT s.*,e.indicator,e.independent_expenditure
    FROM scoped s JOIN diagram e USING(assertion_id)
    WHERE e.indicator IN ('support','oppose') OR e.independent_expenditure
), spending AS (
    SELECT c.payee,c.currency,c.total,sum(x.amount) AS spent
    FROM concentration c JOIN donors d ON (d.payee,d.currency)=(c.payee,c.currency)
    JOIN expenditures x ON (x.payer,x.currency)=(c.payee,c.currency)
      AND x.independent_expenditure AND x.payer<>x.payee
    WHERE d.amount=c.largest AND 100*d.amount >= %(receipt_share)s*c.total
      AND NOT EXISTS (SELECT FROM scoped r JOIN diagram e USING(assertion_id)
                      WHERE (r.payee,r.currency)=(c.payee,c.currency) AND e.undisclosed_payer)
      AND d.days IS NOT NULL AND array_position(d.days,NULL) IS NULL
      AND (x.booked_on IS NULL OR EXISTS (
          SELECT FROM unnest(d.days) paid(day) WHERE x.booked_on-paid.day BETWEEN 0 AND %(receipt_days)s))
    GROUP BY c.payee,c.currency,c.total
    HAVING bool_and(x.booked_on IS NOT NULL AND x.amount IS NOT NULL AND x.amount>=0)
), chains AS (
    SELECT DISTINCT x.payer
    FROM expenditures x JOIN scoped b ON b.payee=x.payer AND b.currency=x.currency
    JOIN scoped a ON a.payee=b.payer AND a.currency=b.currency
    JOIN org origin ON origin.id=a.payer JOIN org mid ON mid.id=b.payer JOIN org vendor ON vendor.id=x.payee
    WHERE x.indicator IN ('support','oppose') AND %(chain_steps)s=3
      AND x.amount>0 AND b.amount>0 AND a.amount>0 AND a.booked_on<=b.booked_on AND b.booked_on<=x.booked_on
      AND a.payer<>b.payer AND x.payer<>ALL(ARRAY[a.payer,b.payer])
      AND x.payee<>ALL(ARRAY[a.payer,b.payer,x.payer])
), cases AS (
    SELECT r.entity_id,'recent_formation' AS method
    FROM registration r JOIN starts s ON s.payer=r.entity_id
    WHERE r.series='formation' AND s.day-r.day BETWEEN 0 AND %(formation_days)s
    UNION ALL
    SELECT r.entity_id,'post_election_disclosure'
    FROM registration r JOIN first_donors d ON d.payee=r.entity_id
    WHERE r.series='scheduled_election' AND (d.stamp AT TIME ZONE 'UTC')::date-r.day >= %(days_after)s
    UNION ALL SELECT payee,'single_source_committee' FROM concentration WHERE 100*largest >= %(donor_share)s*total
    UNION ALL SELECT payee,'pass_through_spending' FROM spending WHERE 100*spent >= %(spending_share)s*total
    UNION ALL SELECT payer,'multi_step_chain' FROM chains
)
SELECT c.method,count(DISTINCT c.entity_id)
FROM cases c JOIN org o ON o.id=c.entity_id
WHERE o.org_class='committee' OR c.method IN ('multi_step_chain','pass_through_spending')
GROUP BY c.method ORDER BY c.method;
