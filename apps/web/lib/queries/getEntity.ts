import { rows } from "./client";
import type { Entity } from "../research";
import { entitySource } from "./fragments";
export function getEntity(id: string): Promise<Entity[]> {
  return rows<Entity>(
    `SELECT e.*, ${entitySource} AS source_id FROM api.entity e WHERE e.id=$1`,
    [id],
  );
}
