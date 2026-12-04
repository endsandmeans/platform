import { rows } from "./client";
import { filterArgs, type Params, type Edge } from "../research";
import { edgeSelect, filtered } from "./fragments";
export function getNetworkRelationships(
  p: Params,
  id: string,
  depth: number,
): Promise<Edge[]> {
  return rows<Edge>(
    `WITH RECURSIVE selected AS MATERIALIZED (${filtered}), walk(node,path,edge,depth) AS (
      SELECT $6::uuid,ARRAY[$6::uuid],NULL::uuid,0
      UNION ALL SELECT step.next,w.path||step.next,step.id,w.depth+1 FROM walk w CROSS JOIN LATERAL (
        SELECT r.id,CASE WHEN r.subject=w.node THEN r.object ELSE r.subject END AS next FROM selected r
        WHERE w.node IN (r.subject,r.object) AND NOT (CASE WHEN r.subject=w.node THEN r.object ELSE r.subject END)=ANY(w.path)
        ORDER BY r.id LIMIT 8
      ) step WHERE w.depth<$7::int
    ) ${edgeSelect} JOIN (SELECT DISTINCT edge FROM walk WHERE edge IS NOT NULL) x ON x.edge=r.id ORDER BY r.id LIMIT 50`,
    [...filterArgs(p), id, depth],
  );
}
