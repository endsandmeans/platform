WITH expected AS MATERIALIZED (
    SELECT md5('volume-claim-'||n)::uuid AS id,
           md5('volume-filing-'||((n-1)/10+1))::uuid AS source_id,
           'filing-'||((n-1)/10+1) AS source_key,
           'lines['||((n-1)%%10)||']' AS locator,
           md5('volume-organization-'||(1+(n-1)%%20000))::uuid AS payer,
           md5('volume-organization-'||(1+(n+(n-1)/20000)%%20000))::uuid AS payee,
           (1+(n%%81919))/100.0 AS amount
    FROM generate_series(%s::int,1000000) n
), evidence AS MATERIALIZED (
    SELECT assertion_id,source_id,locator,stance FROM api.evidence
), actual AS MATERIALIZED (
    SELECT r.id,r.subject,r.object,e.source_id,e.locator,e.stance,s.source_key,
           t.amount,t.currency,t.payer,t.payee,r.source_id AS primary_source,r.locator AS primary_locator
    FROM api.relationship r FULL JOIN evidence e ON e.assertion_id=r.id
    FULL JOIN api.transfer t ON t.assertion_id=r.id
    LEFT JOIN api.source s ON s.id=e.source_id
)
SELECT count(*),count(*) FILTER (WHERE x.id IS NULL OR a.id IS NULL OR
    (a.primary_source,a.primary_locator,a.source_id,a.source_key,a.locator,a.stance,
     a.subject,a.object,a.payer,a.payee,a.amount,a.currency)
    IS DISTINCT FROM
    (x.source_id,x.locator,x.source_id,x.source_key,x.locator,'basis'::text,
     x.payer,x.payee,x.payer,x.payee,x.amount,'USD'::text))
FROM expected x FULL JOIN actual a USING(id);
