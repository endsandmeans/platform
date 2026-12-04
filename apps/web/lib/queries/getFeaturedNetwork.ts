import { rows } from "./client";
import { filterArgs, type Params, type Edge } from "../research";
import { edgeSelect, filtered } from "./fragments";
export function getFeaturedNetwork(p: Params): Promise<Edge[]> {
  return rows<Edge>(
    `WITH selected AS MATERIALIZED (${filtered}), endpoints AS (
      SELECT subject AS node,id FROM selected UNION SELECT object,id FROM selected
    ), focus AS (SELECT node FROM endpoints GROUP BY node ORDER BY count(*) DESC,node LIMIT 1)
    ${edgeSelect} JOIN selected s ON s.id=r.id JOIN focus f ON f.node IN (r.subject,r.object)
    ORDER BY r.id LIMIT 12`,
    filterArgs(p),
  );
}
