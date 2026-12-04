export const edgeSelect = `SELECT r.id,r.subject,r.object,a.name src,b.name dst,r.predicate,
  r.source_id,r.id AS assertion_id,r.classification,r.challenged,t.amount::text,t.currency FROM api.relationship r
  JOIN api.entity a ON a.id=r.subject JOIN api.entity b ON b.id=r.object
  LEFT JOIN api.transfer t ON t.assertion_id=r.id`;
// Shared parameters for discovery, search, graph and table. No interpolated user SQL.
export const filtered = `SELECT r.* FROM api.relationship r WHERE
  ($1::text IS NULL OR r.predicate=$1)
  AND ($2::date IS NULL OR coalesce(r.effective_to,r.effective_from) >= $2)
  AND ($3::date IS NULL OR r.effective_from <= $3)
  AND ($2::date IS NULL OR $3::date IS NULL OR $2 <= $3)
  AND (($4::text IS NULL AND $5::text IS NULL) OR EXISTS
   (SELECT FROM api.place p WHERE p.assertion_id=r.id AND ($4 IS NULL OR p.place=$4)
   AND ($5 IS NULL OR p.role=$5)))`;

// Only direct entity-to-source associations support the published identity.
export const entitySource = `(SELECT x.source_id FROM api.entity_source x JOIN api.source s ON s.id=x.source_id WHERE x.entity_id=e.id
 ORDER BY EXISTS(SELECT FROM api.filing_field f WHERE f.source_id=x.source_id
   AND f.field IN ('CMTE_NM','TAXPAYER_NAME') AND f.value=e.name) DESC,
   s.retrieved_at DESC,s.version DESC,x.source_id LIMIT 1)`;
