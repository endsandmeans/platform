import { rows } from "./client";
import { usesDocumentedEvidence } from "../discovery";
import { filterArgs, type Params, type Edge } from "../research";
import { edgeSelect, relationshipFilter } from "./fragments";
export function getNetworkRelationships(
  p: Params,
  id: string,
  depth: number,
): Promise<Edge[]> {
  return rows<Edge>(
    `WITH RECURSIVE walk(node,path,edge,depth) AS (
      SELECT $6::uuid,ARRAY[$6::uuid],NULL::uuid,0
      UNION ALL SELECT step.next,w.path||step.next,step.id,w.depth+1 FROM walk w CROSS JOIN LATERAL (
        SELECT r.id,CASE WHEN r.subject=r.object THEN NULL WHEN r.subject=w.node THEN r.object ELSE r.subject END AS next FROM api.edge_record r
        WHERE (w.node=r.subject OR w.node=r.object) AND ${relationshipFilter}
        AND (NOT $8::bool OR (r.classification='documented' AND NOT r.challenged))
        AND (r.subject=r.object OR NOT (CASE WHEN r.subject=w.node THEN r.object ELSE r.subject END)=ANY(w.path))
        /* metric:record_order */ ORDER BY r.id LIMIT 8
      ) step WHERE w.depth<$7::int
    ), picked AS (
      SELECT DISTINCT edge FROM walk WHERE edge IS NOT NULL /* metric:record_order */ ORDER BY edge LIMIT 50
    ) SELECT detail.* FROM picked CROSS JOIN LATERAL (
      ${edgeSelect} WHERE r.id=picked.edge LIMIT 1
    ) detail /* metric:record_order */ ORDER BY detail.id`,
    [...filterArgs(p), id, depth, usesDocumentedEvidence(p)], "bounded_network_relationships",
  );
}
