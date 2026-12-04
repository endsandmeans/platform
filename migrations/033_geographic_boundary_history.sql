-- Closing an open period is allowed when every dated association still overlaps.
-- A changed name, code, parent or boundary is another referenced version.
CREATE TRIGGER stable_geographic_place BEFORE UPDATE OR DELETE ON core.geographic_place
FOR EACH ROW EXECUTE FUNCTION core.immutable();
CREATE FUNCTION core.guard_geographic_history() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    IF TG_OP='DELETE' OR OLD.valid_to IS NOT NULL OR NEW.valid_to IS NULL
       OR (to_jsonb(OLD)-'valid_to') IS DISTINCT FROM (to_jsonb(NEW)-'valid_to') THEN
        RAISE EXCEPTION 'Preserve the geographic reference and insert a new version';
    END IF;
    PERFORM pg_advisory_xact_lock(21873011);
    IF EXISTS (SELECT FROM core.geography g JOIN core.assertion a ON (a.dataset,a.id)=(g.dataset,g.assertion_id)
        WHERE (g.dataset,g.place_version_id)=(OLD.dataset,OLD.id) AND a.effective_from IS NOT NULL
          AND NOT daterange(a.effective_from,coalesce(a.effective_to,a.effective_from),'[]')
              && daterange(NEW.valid_from,NEW.valid_to,'[]')) THEN
        RAISE EXCEPTION 'Geographic boundary would exclude an existing dated association';
    END IF;
    RETURN NEW;
END $$;
CREATE TRIGGER preserve_geographic_version BEFORE UPDATE OR DELETE ON core.geographic_version
    FOR EACH ROW EXECUTE FUNCTION core.guard_geographic_history();
CREATE FUNCTION core.guard_geographic_association() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    PERFORM pg_advisory_xact_lock(21873011);
    IF EXISTS (SELECT FROM core.assertion a,core.geographic_version v
      WHERE (a.dataset,a.id)=(NEW.dataset,NEW.assertion_id) AND (v.dataset,v.id)=(NEW.dataset,NEW.place_version_id)
       AND a.effective_from IS NOT NULL AND NOT daterange(a.effective_from,coalesce(a.effective_to,a.effective_from),'[]')
          && daterange(v.valid_from,v.valid_to,'[]')) THEN
        RAISE EXCEPTION 'Claim date falls outside the referenced geographic boundary';
    END IF;
    RETURN NEW;
END $$;
CREATE TRIGGER dated_geographic_association BEFORE INSERT OR UPDATE ON core.geography
    FOR EACH ROW EXECUTE FUNCTION core.guard_geographic_association();
