CREATE FUNCTION core.geographic_span(v core.geographic_version) RETURNS daterange LANGUAGE sql IMMUTABLE AS $$
    SELECT daterange(coalesce(v.valid_from,api.period_start(v.partial_from)),coalesce(v.valid_to,api.period_end(v.partial_to)),'[]')
$$;
CREATE FUNCTION core.assertion_span(a core.assertion) RETURNS daterange LANGUAGE sql IMMUTABLE AS $$
    SELECT daterange(coalesce(a.effective_from,api.period_start(a.partial_from),a.effective_to,api.period_start(a.partial_to)),
        coalesce(a.effective_to,api.period_end(a.partial_to),a.effective_from,api.period_end(a.partial_from)),'[]')
$$;
CREATE OR REPLACE FUNCTION core.validate_geographic_version() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    -- Reference changes are rare. Serialize edits to prevent concurrent overlaps or parent cycles.
    PERFORM pg_advisory_xact_lock(21873011);
    IF EXISTS (SELECT FROM core.geographic_version v WHERE (v.dataset,v.place_id)=(NEW.dataset,NEW.place_id)
        AND v.id<>NEW.id AND core.geographic_span(v) && core.geographic_span(NEW)) THEN
        RAISE EXCEPTION 'Geographic versions overlap';
    END IF;
    IF EXISTS (WITH RECURSIVE ancestors(id,period) AS (
        SELECT NEW.parent_id,core.geographic_span(NEW)
        UNION SELECT v.parent_id,a.period * core.geographic_span(v)
          FROM ancestors a JOIN core.geographic_version v ON v.dataset=NEW.dataset AND v.place_id=a.id
          WHERE v.parent_id IS NOT NULL AND a.period && core.geographic_span(v)
    ) SELECT FROM ancestors WHERE id=NEW.place_id) THEN
        RAISE EXCEPTION 'Geographic parent cycle';
    END IF;
    RETURN NEW;
END $$;
CREATE OR REPLACE FUNCTION core.guard_geographic_history() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    IF TG_OP='DELETE' OR (OLD.valid_to IS NOT NULL OR OLD.partial_to IS NOT NULL) OR (NEW.valid_to IS NULL AND NEW.partial_to IS NULL)
       OR (to_jsonb(OLD)-'valid_to'-'partial_to') IS DISTINCT FROM (to_jsonb(NEW)-'valid_to'-'partial_to') THEN
        RAISE EXCEPTION 'Preserve the geographic reference and insert a new version';
    END IF;
    PERFORM pg_advisory_xact_lock(21873011);
    IF EXISTS (SELECT FROM core.geography g JOIN core.assertion a ON (a.dataset,a.id)=(g.dataset,g.assertion_id)
        WHERE (g.dataset,g.place_version_id)=(OLD.dataset,OLD.id) AND NOT core.assertion_span(a)
              && core.geographic_span(NEW)) THEN
        RAISE EXCEPTION 'Geographic boundary would exclude an existing dated association';
    END IF;
    RETURN NEW;
END $$;
CREATE OR REPLACE FUNCTION core.guard_geographic_association() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    PERFORM pg_advisory_xact_lock(21873011);
    IF EXISTS (SELECT FROM core.assertion a,core.geographic_version v
      WHERE (a.dataset,a.id)=(NEW.dataset,NEW.assertion_id) AND (v.dataset,v.id)=(NEW.dataset,NEW.place_version_id)
       AND NOT core.assertion_span(a)
          && core.geographic_span(v)) THEN
        RAISE EXCEPTION 'Claim date falls outside the referenced geographic boundary';
    END IF;
    RETURN NEW;
END $$;
