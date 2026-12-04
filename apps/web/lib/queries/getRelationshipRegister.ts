import { rows } from "./client";
import { filterArgs, param, uuid, type Params, type Edge } from "../research";
import { edgeSelect, relationshipFilter } from "./fragments";
export function getRelationshipRegister(p: Params): Promise<Edge[]> {
  return rows<Edge>(
    `${edgeSelect} WHERE ${relationshipFilter} AND ($6::uuid IS NULL OR r.id>$6)
      /* metric:record_order */ ORDER BY r.id LIMIT 25`,
    [...filterArgs(p), uuid(param(p, "after")) ? param(p, "after") : null],
  );
}
