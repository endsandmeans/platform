import { rows } from "./client";
import type { SourceRecord } from "./types";
export function getSourceRecord(id: string): Promise<SourceRecord[]> {
  return rows<SourceRecord>(
    "SELECT s.*,p.*,c.publisher_filed_at,c.first_published_at FROM api.source s JOIN api.source_conditions p ON p.source_id=s.id JOIN api.filing_clock c ON c.source_id=s.id WHERE s.id=$1",
    [id],
  );
}
