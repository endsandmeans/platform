import { rows } from "./client";
import type { SourceRecord } from "./types";
export function getEntitySources(id: string): Promise<SourceRecord[]> {
  return rows<SourceRecord>(
    `SELECT s.*,s.id AS source_id FROM api.entity_source x JOIN api.source s ON s.id=x.source_id WHERE x.entity_id=$1 ORDER BY s.publisher,s.source_key,s.version DESC LIMIT 50`,
    [id],
  );
}
