import { rows } from "./client";
import type { SourceRecord } from "./types";
export function getSourceRecord(id: string): Promise<SourceRecord[]> {
  return rows<SourceRecord>(
    "SELECT s.*,p.* FROM api.source s JOIN api.source_conditions p ON p.source_id=s.id WHERE s.id=$1",
    [id],
  );
}
