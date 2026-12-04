import { rows } from "./client";
import { filterArgs, type Params, type Entity } from "../research";
import { filtered, entitySource } from "./fragments";
export function getRankedCampaigns(
  p: Params,
): Promise<(Entity & { links: number })[]> {
  return rows<Entity & { links: number }>(
    `WITH selected AS (${filtered}), members AS (
      SELECT object AS campaign,subject FROM api.relationship WHERE predicate='member_of'
      AND classification='documented' AND NOT challenged)
      SELECT e.id,e.name,e.kind,${entitySource} AS source_id,count(DISTINCT s.id)::int links
      FROM api.entity e JOIN members m ON m.campaign=e.id
      JOIN selected s ON s.subject=m.subject OR s.object=m.subject
      GROUP BY e.id,e.name,e.kind ORDER BY links DESC,e.name,e.id LIMIT 8`,
    filterArgs(p),
  );
}
