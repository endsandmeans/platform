import { rows } from "./client";
import { edgeSelect, filtered } from "./fragments";
import { filterArgs, type Edge, type Params } from "../research";
export function getNetworkBranchRelationships(
  params: Params,
  root: string,
  limit: number,
): Promise<Edge[]> {
  return rows<Edge>(
    `WITH selected AS (${filtered}) ${edgeSelect}
 JOIN selected s ON s.id=r.id WHERE $6::uuid IN(r.subject,r.object)
 ORDER BY r.id LIMIT $7`,
    [...filterArgs(params), root, limit],
  );
}
