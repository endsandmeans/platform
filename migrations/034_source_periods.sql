-- Calendar bounds support comparisons only. The original precision is the display value.
CREATE FUNCTION api.period_precision(p text) RETURNS text LANGUAGE sql IMMUTABLE PARALLEL SAFE AS $$
    SELECT CASE WHEN p ~ '^[0-9]{4}$' THEN 'year'
                WHEN p ~ '^[0-9]{4}-Q[1-4]$' THEN 'quarter'
                WHEN p ~ '^[0-9]{4}-(0[1-9]|1[0-2])$' THEN 'month'
                WHEN p ~ '^[0-9]{4}-(0[1-9]|1[0-2])-(0[1-9]|[12][0-9]|3[01])$'
                    AND pg_input_is_valid(p,'date') THEN 'day'
                ELSE 'unknown' END
$$;
CREATE DOMAIN core.source_period AS text CHECK (VALUE IS NULL OR
    (left(VALUE,4)<>'0000' AND api.period_precision(VALUE)<>'unknown'));
CREATE FUNCTION api.period_start(p text) RETURNS date LANGUAGE sql IMMUTABLE STRICT PARALLEL SAFE AS $$
    SELECT CASE api.period_precision(p)
        WHEN 'year' THEN make_date(left(p,4)::int,1,1)
        WHEN 'quarter' THEN make_date(left(p,4)::int,right(p,1)::int*3-2,1)
        WHEN 'month' THEN make_date(left(p,4)::int,right(p,2)::int,1)
        WHEN 'day' THEN make_date(left(p,4)::int,substr(p,6,2)::int,right(p,2)::int) END
$$;
CREATE FUNCTION api.period_end(p text) RETURNS date LANGUAGE sql IMMUTABLE STRICT PARALLEL SAFE AS $$
    SELECT CASE api.period_precision(p)
        WHEN 'year' THEN (api.period_start(p)+interval '1 year'-interval '1 day')::date
        WHEN 'quarter' THEN (api.period_start(p)+interval '3 months'-interval '1 day')::date
        WHEN 'month' THEN (api.period_start(p)+interval '1 month'-interval '1 day')::date
        WHEN 'day' THEN api.period_start(p) END
$$;
CREATE FUNCTION api.period_label(exact_day date, reported text) RETURNS text LANGUAGE sql STABLE PARALLEL SAFE AS $$
    SELECT coalesce(to_char(exact_day,'YYYY-MM-DD'),reported)
$$;
CREATE FUNCTION api.matches_period(first_period text,last_period text,since date,until_date date)
RETURNS boolean LANGUAGE sql IMMUTABLE PARALLEL SAFE AS $$
    SELECT (since IS NULL AND until_date IS NULL) OR (
        (since IS NULL OR until_date IS NULL OR since<=until_date)
        AND coalesce(first_period,last_period) IS NOT NULL
        AND (since IS NULL OR api.period_end(coalesce(last_period,first_period))>=since)
        AND (until_date IS NULL OR api.period_start(coalesce(first_period,last_period))<=until_date))
$$;
CREATE FUNCTION core.valid_partial(exact_day date,partial core.source_period) RETURNS boolean
LANGUAGE sql IMMUTABLE AS $$ SELECT partial IS NULL OR (exact_day IS NULL AND api.period_precision(partial)<>'day') $$;
GRANT EXECUTE ON FUNCTION api.period_precision(text),api.period_start(text),api.period_end(text),
    api.period_label(date,text),api.matches_period(text,text,date,date) TO em_reader,em_demo_reader;

ALTER TABLE core.source_record
    ADD COLUMN partial_publication core.source_period, ADD COLUMN partial_filing core.source_period,
    ADD COLUMN reporting_start core.source_period, ADD COLUMN reporting_end core.source_period,
    ADD COLUMN fiscal_year integer CHECK(fiscal_year BETWEEN 1 AND 9999),
    ADD COLUMN calendar_year integer CHECK(calendar_year BETWEEN 1 AND 9999),
    ADD CHECK(core.valid_partial(published_on,partial_publication) AND core.valid_partial(filed_on,partial_filing)),
    ADD CHECK(api.period_start(reporting_start)<=api.period_end(reporting_end));
CREATE FUNCTION core.read_filing_periods() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE submitted text:=NEW.original->>'SUB_DATE'; tax text:=NEW.original->>'TAX_PERIOD';
BEGIN
    IF NEW.dataset='public_record' AND NEW.publisher='Internal Revenue Service' THEN
        IF NEW.filed_on IS NULL AND submitted ~ '^[0-9]{4}$' THEN NEW.partial_filing:=submitted; END IF;
        IF tax ~ '^[0-9]{6}$' THEN NEW.reporting_end:=left(tax,4)||'-'||right(tax,2); END IF;
    END IF;
    RETURN NEW;
END $$;
CREATE TRIGGER filing_periods BEFORE INSERT ON core.source_record FOR EACH ROW EXECUTE FUNCTION core.read_filing_periods();
ALTER TABLE core.source_record DISABLE TRIGGER source_history;
UPDATE core.source_record SET
    partial_filing=CASE WHEN filed_on IS NULL AND original->>'SUB_DATE' ~ '^[0-9]{4}$' THEN original->>'SUB_DATE' END,
    reporting_end=CASE WHEN original->>'TAX_PERIOD' ~ '^[0-9]{6}$' THEN
        left(original->>'TAX_PERIOD',4)||'-'||right(original->>'TAX_PERIOD',2) END WHERE terms_key='irs';
ALTER TABLE core.source_record ENABLE TRIGGER source_history;

ALTER TABLE core.assertion ADD COLUMN partial_from core.source_period, ADD COLUMN partial_to core.source_period,
    ADD CHECK(core.valid_partial(effective_from,partial_from) AND core.valid_partial(effective_to,partial_to)),
    ADD CHECK(coalesce(effective_from,api.period_start(partial_from))<=coalesce(effective_to,api.period_end(partial_to)));
ALTER TABLE core.assertion DISABLE TRIGGER claim_history;
UPDATE core.assertion a SET partial_from=s.partial_filing FROM core.source_record s
    WHERE (a.dataset,a.source_id)=(s.dataset,s.id) AND a.predicate='identified_in_filing'
        AND a.effective_from IS NULL AND s.terms_key='irs' AND s.partial_filing IS NOT NULL;
ALTER TABLE core.assertion ENABLE TRIGGER claim_history;
ALTER TABLE core.transfer ALTER COLUMN booked_on DROP NOT NULL, ADD COLUMN booked_period core.source_period,
    ADD CHECK(core.valid_partial(booked_on,booked_period)), ADD CHECK(coalesce(booked_on::text,booked_period) IS NOT NULL);
ALTER TABLE core.geographic_version ADD COLUMN partial_from core.source_period, ADD COLUMN partial_to core.source_period,
    ADD CHECK(core.valid_partial(valid_from,partial_from) AND core.valid_partial(valid_to,partial_to)),
    ADD CHECK(coalesce(valid_from,api.period_start(partial_from))<=coalesce(valid_to,api.period_end(partial_to)));
