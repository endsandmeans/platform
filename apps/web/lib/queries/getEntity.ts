import { currentTypeEvidence } from "./fragments";
import { rows } from "./client";
import type { Entity } from "../research";
export function getEntity(id: string): Promise<Entity[]> {
  return rows<Entity>(
    `SELECT e.*, e.name_source_id AS source_id,e.name_classification AS classification,e.name_attribute_id AS attribute_id,
      ${currentTypeEvidence} AS type_evidence FROM api.entity e WHERE e.id=coalesce((SELECT survivor FROM api.entity_redirect WHERE origin=$1),$1)`,
    [id],
  );
}
