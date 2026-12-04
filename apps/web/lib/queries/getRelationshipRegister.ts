import { rows } from "./client";
import { filterArgs, param, uuid, type Params, type Edge } from "../research";
import { edgeSelect, filtered } from "./fragments";
export function getRelationshipRegister(p: Params): Promise<Edge[]> {
  return rows<Edge>(
    `WITH selected AS (${filtered}) ${edgeSelect}
      JOIN selected s ON s.id=r.id WHERE ($6::uuid IS NULL OR r.id>$6)
      ORDER BY r.id LIMIT 25`,
    [...filterArgs(p), uuid(param(p, "after")) ? param(p, "after") : null],
  );
}
