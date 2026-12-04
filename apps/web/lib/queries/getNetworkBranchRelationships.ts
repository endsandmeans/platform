import { rows } from "./client";
import { edgeSelect, relationshipFilter } from "./fragments";
import { usesDocumentedEvidence } from "../discovery";
import { filterArgs, type Edge, type Params } from "../research";
export function getNetworkBranchRelationships(
  params: Params,
  root: string,
  limit: number,
): Promise<Edge[]> {
  return rows<Edge>(
    `${edgeSelect} WHERE ${relationshipFilter} AND (NOT $8::bool OR (r.classification='documented' AND NOT r.challenged)) AND $6::uuid IN(r.subject,r.object)
 /* metric:record_order */ ORDER BY r.id LIMIT $7`,
    [
      ...filterArgs(params),
      root,
      limit,
      usesDocumentedEvidence(params),
    ],
  );
}
