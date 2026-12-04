-- Keep prior name-based links readable. New links carry stable reference IDs.
CREATE FUNCTION api.matches_place(selector text,place_id uuid,label text) RETURNS boolean
LANGUAGE sql IMMUTABLE PARALLEL SAFE AS $$ SELECT $1 IS NULL OR $1=$2::text OR $1=$3 $$;
GRANT EXECUTE ON FUNCTION api.matches_place(text,uuid,text) TO em_reader,em_demo_reader;

CREATE OR REPLACE FUNCTION api.list_relationships(category text DEFAULT NULL, since date DEFAULT NULL,
    until_date date DEFAULT NULL, place_name text DEFAULT NULL, place_role text DEFAULT NULL,
    after_id uuid DEFAULT NULL, page_size integer DEFAULT 50)
RETURNS SETOF api.relationship LANGUAGE sql STABLE AS $$
    SELECT r.* FROM api.relationship r
    WHERE (category IS NULL OR r.predicate=category)
      AND (since IS NULL OR coalesce(r.effective_to,r.effective_from) >= since)
      AND (until_date IS NULL OR r.effective_from <= until_date)
      AND (since IS NULL OR until_date IS NULL OR since <= until_date)
      AND ((place_name IS NULL AND place_role IS NULL) OR EXISTS (
          SELECT FROM api.place p WHERE p.assertion_id=r.id AND api.matches_place(place_name,p.place_id,p.place)
          AND (place_role IS NULL OR p.role=place_role)))
      AND (after_id IS NULL OR r.id > after_id)
    ORDER BY r.id LIMIT greatest(0,least(coalesce(page_size,50),100))
$$;

CREATE OR REPLACE FUNCTION api.anchor_metric_records(category text,since date,until_date date,place_name text,place_role text,metric text)
RETURNS TABLE(anchor_id uuid,assertion_id uuid) LANGUAGE sql STABLE AS $$
 WITH selected AS MATERIALIZED (
   SELECT r.id,r.subject,r.object FROM api.relationship r
   WHERE r.classification='documented' AND NOT r.challenged
     AND (category IS NULL OR r.predicate=category)
     AND (since IS NULL OR coalesce(r.effective_to,r.effective_from)>=since)
     AND (until_date IS NULL OR r.effective_from<=until_date)
     AND (since IS NULL OR until_date IS NULL OR since<=until_date)
     AND ((place_name IS NULL AND place_role IS NULL) OR EXISTS(SELECT FROM api.place p WHERE p.assertion_id=r.id
          AND api.matches_place(place_name,p.place_id,p.place) AND (place_role IS NULL OR p.role=place_role)))
     AND (metric='documented_links' OR (metric='documented_transfers' AND r.id IN(SELECT assertion_id FROM api.transfer)))
 ) SELECT subject,id FROM selected UNION SELECT object,id FROM selected
$$;

CREATE OR REPLACE FUNCTION api.boundary_transfer_basis(members uuid[],category text DEFAULT NULL,since date DEFAULT NULL,
    until_date date DEFAULT NULL,place_name text DEFAULT NULL,place_role text DEFAULT NULL)
RETURNS TABLE(assertion_id uuid,currency text,amount numeric,booked_on date,payer_in boolean,payee_in boolean)
LANGUAGE sql STABLE AS $$
 SELECT t.assertion_id,t.currency,t.amount,t.booked_on,t.payer=ANY($1),t.payee=ANY($1)
 FROM api.transfer t WHERE (t.payer=ANY($1) OR t.payee=ANY($1))
  AND ($3 IS NULL OR t.booked_on>=$3) AND ($4 IS NULL OR t.booked_on<=$4)
  AND ($2 IS NULL OR EXISTS(SELECT FROM api.relationship r WHERE r.id=t.assertion_id AND r.predicate=$2))
  AND (($5 IS NULL AND $6 IS NULL) OR EXISTS(SELECT FROM api.place p WHERE p.assertion_id=t.assertion_id
       AND api.matches_place($5,p.place_id,p.place) AND ($6 IS NULL OR p.role=$6)))
$$;
