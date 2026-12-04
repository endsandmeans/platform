import { rows } from "./client";
import type { Edge } from "../research";
import { edgeSelect } from "./fragments";
export function getEntityRelationships(id: string): Promise<Edge[]> {
  return rows<Edge>(
    edgeSelect + " WHERE r.subject=$1 OR r.object=$1 /* metric:record_order */ ORDER BY r.id LIMIT 50",
    [id],
  );
}
