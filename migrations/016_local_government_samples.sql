-- Prepared government samples use a distinct local login grant. A generic public
-- reader never acquires this permission through a request parameter.
SELECT pg_advisory_xact_lock(21873002);
DO $$ BEGIN
 IF NOT EXISTS(SELECT FROM pg_roles WHERE rolname='em_local_samples_reader') THEN
    CREATE ROLE em_local_samples_reader NOLOGIN IN ROLE em_reader;
 END IF;
END $$;

CREATE VIEW core.eligible_terms AS
SELECT terms_key,policy FROM core.source_terms
WHERE NOT flagged AND nullif(policy->>'sha256','') IS NOT NULL AND (
    (terms_key='synthetic' AND policy->>'review_level'='demonstration')
    OR (terms_key<>'synthetic' AND (
        (policy->>'review_level'='prepared' AND (policy->>'official_government')::boolean
          AND (policy->>'bounded_sample_limit')::integer BETWEEN 1 AND 30)
        OR (policy->>'review_level' IN ('founder','legal') AND nullif(policy->>'reviewer','') IS NOT NULL
          AND nullif(policy->>'review_date','') IS NOT NULL)
    ))
);

CREATE OR REPLACE VIEW core.admitted_terms AS
SELECT terms_key,policy FROM core.eligible_terms
WHERE terms_key='synthetic'
   OR pg_has_role(current_user,'em_local_samples_reader','member')
   OR (policy->>'review_level'='legal' AND (policy->>'public_deployment_approved')::boolean IS TRUE)
   -- Generated test policies exist only inside a disposable fixture database.
   OR (policy->>'fixture_only'='true' AND current_database() ~ '^em_(test|fec)_[a-f0-9]{32}$');

CREATE FUNCTION core.require_import_scope(key text, requested_limit integer, local_sample boolean)
RETURNS boolean LANGUAGE plpgsql AS $$
DECLARE p jsonb;
BEGIN
    PERFORM 1 FROM core.source_terms WHERE terms_key=key FOR SHARE;
    SELECT policy INTO p FROM core.eligible_terms WHERE terms_key=key;
    IF p IS NULL OR (key='synthetic' AND NOT local_sample)
       OR (p->>'review_level'='prepared' AND
         (NOT local_sample OR requested_limit IS NULL OR requested_limit<=0
          OR requested_limit>(p->>'bounded_sample_limit')::integer))
       OR (NOT local_sample AND (p->>'requires_legal_review')::boolean AND p->>'review_level'<>'legal') THEN
        RAISE EXCEPTION 'Source terms for % are missing, changed or awaiting required review for this scope',key;
    END IF;
    RETURN true;
END $$;
CREATE OR REPLACE FUNCTION core.require_source_terms(source_key text) RETURNS boolean
LANGUAGE sql AS $$ SELECT core.require_import_scope(source_key,30,true) $$;
