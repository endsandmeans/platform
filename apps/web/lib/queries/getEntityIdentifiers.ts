import { rows } from "./client";
import type { EntityIdentifier } from "./types";

export function getEntityIdentifiers(id: string): Promise<EntityIdentifier[]> {
  return rows<EntityIdentifier>(
    `SELECT namespace,identifier,source_id FROM api.entity_identifier
     WHERE entity_id=$1 /* metric:identifier_order */ ORDER BY namespace,identifier`,
    [id],
  );
}
