-- The evidence union expanded the reader's relationship publication checks in
-- both arms. Read the admitted sets once in this statement, then join their IDs.
CREATE OR REPLACE VIEW api.relationship_documentation WITH (security_barrier=true) AS
WITH relations AS MATERIALIZED (
    SELECT dataset,id,source_id FROM api.relationship
), sources AS MATERIALIZED (
    SELECT dataset,id,coalesce(publication_period,filing_period) AS period FROM api.source
), references_in_scope AS (
    SELECT dataset,id AS assertion_id,source_id FROM relations
    UNION ALL
    SELECT r.dataset,r.id,c.source_id FROM relations r JOIN core.citation c
        ON (c.dataset::text,c.assertion_id)=(r.dataset,r.id) WHERE c.stance='supports'
), candidates AS (
    SELECT r.dataset,r.assertion_id,jsonb_agg(jsonb_build_object('source_id',s.id,'period',s.period)) AS dates
    FROM references_in_scope r JOIN sources s ON (s.dataset,s.id)=(r.dataset,r.source_id)
    GROUP BY r.dataset,r.assertion_id
)
SELECT c.dataset,c.assertion_id,api.documentation_age(c.dates,api.documentation_day(),p.older_after_days,p.version) documentation
FROM candidates c CROSS JOIN api.relationship_age_policy p;
