-- Evaluate dates only for requested edges. Age is relative to the reader's
-- comparison day, so an age label cannot be stored permanently with an edge.
CREATE OR REPLACE VIEW api.relationship_documentation WITH (security_barrier=true) AS
SELECT r.dataset,r.id AS assertion_id,
    api.documentation_age((
        SELECT jsonb_agg(jsonb_build_object('source_id',s.id,'period',coalesce(s.publication_period,s.filing_period)))
        FROM (
            SELECT r.source_id
            UNION ALL SELECT c.source_id FROM core.citation c
            WHERE c.dataset::text=r.dataset AND c.assertion_id=r.id AND c.stance='supports'
        ) refs JOIN publication.source s ON s.id=refs.source_id AND s.dataset=r.dataset
    ),api.documentation_day(),policy.older_after_days,policy.version) AS documentation
FROM publication.relationship r CROSS JOIN api.relationship_age_policy policy
WHERE (SELECT publication.can_read('relationship'))
UNION ALL
SELECT * FROM publication.live_documentation WHERE NOT (SELECT publication.can_read('relationship'));
