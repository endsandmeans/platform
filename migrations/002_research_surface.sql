CREATE FUNCTION core.validate_claim() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
    source_kind text;
    target_kind text;
BEGIN
    SELECT s.source_kind INTO source_kind FROM core.source_record s
        WHERE (s.dataset,s.id) = (NEW.dataset,NEW.source_id);
    IF NEW.classification = 'documented' AND source_kind IS DISTINCT FROM 'primary' THEN
        RAISE EXCEPTION 'A documented claim requires a primary source';
    END IF;
    IF NEW.predicate = 'member_of' THEN
        SELECT kind INTO target_kind FROM core.entity WHERE (dataset,id) = (NEW.dataset,NEW.object);
        IF target_kind IS DISTINCT FROM 'campaign' OR NEW.classification <> 'documented' THEN
            RAISE EXCEPTION 'Campaign membership requires a documented assertion and campaign target';
        END IF;
    END IF;
    RETURN NEW;
END $$;
CREATE TRIGGER validate_claim BEFORE INSERT ON core.assertion
    FOR EACH ROW EXECUTE FUNCTION core.validate_claim();

CREATE FUNCTION core.validate_transfer() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    IF NOT EXISTS (SELECT FROM core.assertion WHERE (dataset,id) = (NEW.dataset,NEW.assertion_id)
                   AND predicate IN ('funds','contracts_with') AND classification = 'documented') THEN
        RAISE EXCEPTION 'A transaction requires a documented financial assertion';
    END IF;
    RETURN NEW;
END $$;
CREATE TRIGGER validate_transfer BEFORE INSERT ON core.transfer
    FOR EACH ROW EXECUTE FUNCTION core.validate_transfer();

-- A reader cannot choose the dataset via a query argument or session setting.
CREATE VIEW api.entity WITH (security_barrier=true) AS
SELECT dataset::text, id, kind, name FROM core.entity
WHERE dataset = CASE WHEN pg_has_role(current_user,'em_demo_reader','member')
    THEN 'synthetic'::core.dataset ELSE 'public_record'::core.dataset END;

CREATE VIEW api.source WITH (security_barrier=true) AS
SELECT dataset::text, id, publisher, source_key, version, original_url, retrieved_at,
       published_on, filed_on, license, source_kind, extraction, transformation, checksum_sha256
FROM core.source_record WHERE redistributable AND dataset = CASE
    WHEN pg_has_role(current_user,'em_demo_reader','member') THEN 'synthetic'::core.dataset
    ELSE 'public_record'::core.dataset END;

CREATE VIEW api.relationship WITH (security_barrier=true) AS
SELECT a.dataset::text, a.id, a.claim_key, a.revision, a.subject, a.predicate, a.object,
       a.classification::text, a.statement, a.attribution, a.limitations,
       a.effective_from, a.effective_to, a.methodology, a.source_id, a.locator,
       EXISTS (SELECT FROM core.citation c JOIN api.source cs ON cs.id=c.source_id
               WHERE (c.dataset,c.assertion_id)=(a.dataset,a.id) AND c.stance='challenges'
               AND cs.dataset=c.dataset::text) AS challenged
FROM core.assertion a JOIN api.source s ON (s.dataset,s.id)=(a.dataset::text,a.source_id)
WHERE a.reviewed AND NOT EXISTS (
    SELECT FROM core.assertion later WHERE (later.dataset,later.claim_key)=(a.dataset,a.claim_key)
    AND later.revision > a.revision
);
CREATE VIEW api.evidence WITH (security_barrier=true) AS
SELECT dataset, id AS assertion_id, source_id, 'basis'::text AS stance, locator FROM api.relationship
UNION ALL
SELECT r.dataset, r.id, c.source_id, c.stance, c.locator FROM api.relationship r
JOIN core.citation c ON (c.dataset::text,c.assertion_id)=(r.dataset,r.id)
JOIN api.source s ON (s.dataset,s.id)=(r.dataset,c.source_id);

CREATE VIEW api.place WITH (security_barrier=true) AS
SELECT r.dataset, r.id AS assertion_id, g.place, g.role
FROM api.relationship r JOIN core.geography g ON (g.dataset::text,g.assertion_id)=(r.dataset,r.id);
CREATE VIEW api.transfer WITH (security_barrier=true) AS
SELECT r.dataset, r.id AS assertion_id, r.subject AS payer, r.object AS payee,
       t.namespace, t.transaction_key, t.version, t.amount, t.currency, t.category, t.booked_on
FROM core.transfer t JOIN api.relationship r ON (r.dataset,r.id)=(t.dataset::text,t.assertion_id)
WHERE NOT r.challenged AND NOT EXISTS (
    SELECT FROM core.transfer later
    WHERE (later.dataset,later.namespace,later.transaction_key)=(t.dataset,t.namespace,t.transaction_key)
      AND later.version > t.version
);
CREATE FUNCTION api.list_relationships(category text DEFAULT NULL, since date DEFAULT NULL,
    until_date date DEFAULT NULL, place_name text DEFAULT NULL, place_role text DEFAULT NULL,
    after_id uuid DEFAULT NULL, page_size integer DEFAULT 50)
RETURNS SETOF api.relationship LANGUAGE sql STABLE AS $$
    SELECT r.* FROM api.relationship r
    WHERE (category IS NULL OR r.predicate=category)
      AND (since IS NULL OR coalesce(r.effective_to,r.effective_from) >= since)
      AND (until_date IS NULL OR r.effective_from <= until_date)
      AND (since IS NULL OR until_date IS NULL OR since <= until_date)
      AND ((place_name IS NULL AND place_role IS NULL) OR EXISTS (
          SELECT FROM api.place p WHERE p.assertion_id=r.id AND (place_name IS NULL OR p.place=place_name)
          AND (place_role IS NULL OR p.role=place_role)))
      AND (after_id IS NULL OR r.id > after_id)
    ORDER BY r.id LIMIT greatest(0,least(coalesce(page_size,50),100))
$$;

-- Follow outgoing claims. Limit fan-out inside recursion, before expansion.
CREATE FUNCTION api.walk(start_id uuid, depth_limit integer DEFAULT 2)
RETURNS TABLE (entity_path uuid[], edge_path uuid[]) LANGUAGE sql STABLE AS $$
    WITH RECURSIVE walk(nodes,edges) AS (
        SELECT ARRAY[e.id], ARRAY[]::uuid[] FROM api.entity e WHERE e.id=start_id
        UNION ALL
        SELECT w.nodes || step.object, w.edges || step.id FROM walk w
        CROSS JOIN LATERAL (
            SELECT r.id,r.object FROM api.relationship r
            WHERE r.subject=w.nodes[cardinality(w.nodes)] AND NOT r.object=ANY(w.nodes)
            ORDER BY r.id LIMIT 8
        ) step WHERE cardinality(w.edges) < greatest(0,least(coalesce(depth_limit,2),3))
    ) SELECT nodes,edges FROM walk WHERE cardinality(edges)>0 ORDER BY cardinality(edges),edges
$$;

CREATE FUNCTION api.campaign_totals(campaign_id uuid, since date DEFAULT NULL, until_date date DEFAULT NULL)
RETURNS TABLE (currency text, gross_known numeric, external_known numeric, internal_known numeric,
    outgoing_known numeric, unknown_amounts bigint, transaction_count bigint)
LANGUAGE sql STABLE AS $$
    WITH members AS (
        SELECT subject FROM api.relationship WHERE object=campaign_id AND predicate='member_of'
          AND NOT challenged
    ), classified AS (
        SELECT t.*, EXISTS (SELECT FROM members WHERE subject=t.payer) AS payer_in,
                    EXISTS (SELECT FROM members WHERE subject=t.payee) AS payee_in
        FROM api.transfer t WHERE (since IS NULL OR t.booked_on >= since)
          AND (until_date IS NULL OR t.booked_on <= until_date)
    ) SELECT c.currency,sum(amount),sum(amount) FILTER (WHERE NOT payer_in AND payee_in),
          sum(amount) FILTER (WHERE payer_in AND payee_in),sum(amount) FILTER (WHERE payer_in AND NOT payee_in),
          count(*) FILTER (WHERE amount IS NULL),count(*)
      FROM classified c WHERE payer_in OR payee_in GROUP BY c.currency ORDER BY c.currency
$$;
GRANT USAGE ON SCHEMA api TO em_reader, em_demo_reader;
GRANT SELECT ON ALL TABLES IN SCHEMA api TO em_reader, em_demo_reader;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA api TO em_reader, em_demo_reader;
