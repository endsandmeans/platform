-- A contest roster, a Schedule E line and a publisher control are distinct
-- records. The synthetic publisher supplies the contest and candidate keys.
CREATE INDEX contest_filing_sources ON core.source_record ((original->>'contest_id'), publisher, source_key, version)
WHERE dataset='synthetic' AND original->>'record_type' IN ('contest_candidate','schedule_e','contest_control','contest_result');

CREATE VIEW api.contest_filing WITH (security_barrier=true) AS
SELECT s.id source_id, r.original->>'contest_id' contest_id, r.original->>'record_type' record_type,
       r.original->>'office' office, r.original->>'state' state, r.original->>'district' district,
       r.original->>'cycle' cycle, r.original->>'candidate_id' candidate_id,
       r.original->>'candidate_name' candidate_name, r.original->>'party' party,
       CASE WHEN pg_input_is_valid(r.original->>'spender','uuid') THEN (r.original->>'spender')::uuid END spender,
       CASE r.original->>'support_oppose' WHEN 'S' THEN 'support' WHEN 'O' THEN 'oppose' END indicator,
       CASE WHEN r.original->>'amount' ~ '^-?[0-9]{1,18}(\.[0-9]{1,4})?$' THEN (r.original->>'amount')::numeric END amount,
       r.original->>'currency' currency, r.original->>'line_id' line_id,
       r.original->>'event' event, r.original->>'event_day' event_day
FROM core.source_record r JOIN api.source s ON s.dataset=r.dataset::text AND s.id=r.id
WHERE r.dataset='synthetic' AND r.source_kind='primary'
  AND r.original->>'record_type' IN ('contest_candidate','schedule_e','contest_control','contest_result')
  AND r.original->>'contest_id' ~ '^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$'
  AND NOT EXISTS (SELECT FROM core.source_record newer WHERE (newer.dataset,newer.publisher,newer.source_key)=(r.dataset,r.publisher,r.source_key)
                  AND newer.version>r.version);

GRANT SELECT ON api.contest_filing TO em_reader,em_demo_reader;

-- Resolve the candidate within the filed contest. An ambiguous identifier or
-- transaction cannot contribute twice. Keep absent positions visibly unknown.
CREATE VIEW api.contest_expenditure WITH (security_barrier=true) AS
WITH candidates AS (
  SELECT contest_id,candidate_id FROM api.contest_filing WHERE record_type='contest_candidate'
    AND candidate_id IS NOT NULL GROUP BY contest_id,candidate_id HAVING count(*)=1
), lines AS (
  SELECT f.*,count(*) OVER (PARTITION BY f.contest_id,f.spender,f.line_id) AS mentions
  FROM api.contest_filing f WHERE f.record_type='schedule_e' AND f.line_id IS NOT NULL AND f.currency='USD'
)
SELECT l.contest_id,l.candidate_id,l.spender,e.name spender_name,e.name_source_id,e.name_attribute_id,
       l.line_id,l.source_id,l.indicator,l.amount,l.currency
FROM lines l JOIN candidates c USING(contest_id,candidate_id) JOIN api.entity e ON e.id=l.spender
WHERE l.mentions=1 AND e.kind NOT IN ('person','undisclosed_source');
GRANT SELECT ON api.contest_expenditure TO em_reader,em_demo_reader;

-- Totals keep the filed position and fail closed on missing amounts. Only the
-- contest-level total is compared to a control for the complete contest.
CREATE VIEW api.contest_spending WITH (security_barrier=true) AS
SELECT contest_id,spender,candidate_id,indicator,
       CASE WHEN grouping(spender)=0 THEN 'spender' WHEN grouping(candidate_id)=0 THEN 'candidate' ELSE 'contest' END dimension,
       currency, sum(amount) known_amount, count(*)=count(amount) complete
FROM api.contest_expenditure
GROUP BY GROUPING SETS ((contest_id,currency),(contest_id,currency,spender),(contest_id,currency,candidate_id,indicator));
GRANT SELECT ON api.contest_spending TO em_reader,em_demo_reader;
