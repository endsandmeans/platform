import { rows } from "./client";
import type { CitationRecord } from "./types";
export function getClaimCitations(id: string): Promise<CitationRecord[]> {
  return rows<CitationRecord>(
    `SELECT e.stance,e.locator,e.assertion_id,e.source_id,s.* FROM api.evidence e JOIN api.source s ON s.id=e.source_id WHERE e.assertion_id=$1 ORDER BY e.stance,s.id`,
    [id],
  );
}
