import { rows } from "./client";
import type { SourceRecord } from "./types";
export function getSourceRecord(id: string): Promise<SourceRecord[]> {
  return rows<SourceRecord>(
    "SELECT s.*,s.id AS source_id FROM api.source s WHERE s.id=$1",
    [id],
  );
}
