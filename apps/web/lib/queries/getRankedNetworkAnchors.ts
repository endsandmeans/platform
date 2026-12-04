import { rows } from "./client";
import { filterArgs, type Params, type Entity } from "../research";
import { anchorMetric } from "../discovery";
import { entitySource } from "./fragments";
export function getRankedNetworkAnchors(
  params: Params,
): Promise<(Entity & { score: number })[]> {
  return rows(
    `WITH ranked AS (
      SELECT anchor_id,count(*)::integer score FROM api.anchor_metric_records($1,$2,$3,$4,$5,$6)
      GROUP BY anchor_id ORDER BY score DESC,anchor_id LIMIT 8
    ) SELECT e.id,e.name,e.kind,${entitySource} source_id,ranked.score
    FROM ranked JOIN api.entity e ON e.id=ranked.anchor_id ORDER BY ranked.score DESC,e.id`,
    [...filterArgs(params), anchorMetric(params)],
  );
}
