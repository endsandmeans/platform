import { rows } from "./client";
import type { Entity } from "../research";
import { entitySource } from "./fragments";
export function getDirectoryEntities(): Promise<Entity[]> {
  return rows<Entity>(
    `SELECT e.*, ${entitySource} AS source_id FROM api.entity e ORDER BY e.name,e.id LIMIT 12`,
  );
}
