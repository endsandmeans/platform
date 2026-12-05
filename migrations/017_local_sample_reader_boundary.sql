-- A dedicated local reader is sufficient for generated integration records too.
-- Deployment remains closed until the separate written launch decision.
CREATE OR REPLACE VIEW core.admitted_terms AS
SELECT terms_key,policy FROM core.eligible_terms
WHERE terms_key='synthetic' OR pg_has_role(current_user,'em_local_samples_reader','member');
