import { rows } from "./client";
import type { SourceRecord } from "./types";
export function getEntitySources(id: string): Promise<SourceRecord[]> {
  return rows<SourceRecord>(
    `SELECT s.*,s.id AS source_id FROM api.source s WHERE s.id IN (SELECT source_id FROM api.entity_source WHERE entity_id=$1 UNION SELECT source_id FROM api.stated_objective WHERE entity_id=$1) ORDER BY s.publisher,s.source_key,s.version DESC LIMIT 50`,
    [id],
  );
}
