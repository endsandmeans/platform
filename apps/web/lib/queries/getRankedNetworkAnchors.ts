import { currentTypeEvidence } from "./fragments";
import { rows } from "./client";
import { filterArgs, type Params, type Entity } from "../research";
import { anchorMetric } from "../discovery";
export function getRankedNetworkAnchors(
  params: Params,
): Promise<(Entity & { score: number; unreconciled: boolean })[]> {
  const filters = filterArgs(params);
  const metric = anchorMetric(params);
  const scoped = filters.some(Boolean);
  const ranking = scoped
    ? `SELECT anchor_id,bool_or(u.id IS NOT NULL) unreconciled,/* metric:documented_links,documented_transfers */ count(*)::integer score FROM api.anchor_metric_records($1,$2,$3,$4,$5,$6) b
      LEFT JOIN api.unreconciled_assertion u ON u.id=b.assertion_id
      GROUP BY anchor_id`
    : `SELECT anchor_id,unreconciled,score FROM api.default_anchor_ranking WHERE metric=$1`;
  return rows(
    `WITH ranked AS (
      ${ranking} /* metric:documented_links,documented_transfers */ ORDER BY score DESC,anchor_id LIMIT 8
    ) SELECT e.id,e.name,e.kind,e.name_source_id source_id,e.name_classification classification,e.name_attribute_id attribute_id,${currentTypeEvidence} type_evidence,ranked.score,ranked.unreconciled
    FROM ranked JOIN api.entity e ON e.id=ranked.anchor_id /* metric:documented_links,documented_transfers */ ORDER BY ranked.score DESC,e.id`,
    scoped ? [...filters, metric] : [metric],
  );
}
