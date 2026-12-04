// Exact current identity fields from the published entity projection (alias e).
export const currentNameEvidence = `jsonb_build_object('source_id',e.name_source_id,
  'attribute_id',e.name_attribute_id,'classification',e.name_classification)`;
export const currentTypeEvidence = `jsonb_build_object('source_id',e.type_source_id,
  'attribute_id',e.type_attribute_id,'classification',e.type_classification)`;

export const edgeSelect = `SELECT r.id,r.subject,r.object,r.src,r.dst,r.src_source_id,r.src_classification,r.src_attribute_id,
  r.dst_source_id,r.dst_classification,r.dst_attribute_id,r.predicate,r.source_id,r.assertion_id,
  r.classification,r.challenged,r.amount,r.currency,r.filter_start_period,
  (SELECT d.documentation FROM api.relationship_documentation d WHERE d.assertion_id=r.id) documentation
  FROM api.edge_record r`;
// The edge and evidence projections share the same inclusive scope.
export const relationshipFilter = `($1::text IS NULL OR r.predicate=$1)
  AND api.matches_period(r.filter_start_period,r.filter_end_period,$2::date,$3::date)
  AND (($4::text IS NULL AND $5::text IS NULL) OR EXISTS
   (SELECT FROM api.place p WHERE p.assertion_id=r.id AND api.matches_place($4,p.place_id,p.place)
   AND ($5 IS NULL OR p.role=$5)))`;

export const filtered = `SELECT r.* FROM api.relationship r WHERE ${relationshipFilter}`;
