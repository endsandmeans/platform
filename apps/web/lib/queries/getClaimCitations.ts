import { rows } from "./client";
import type { CitationRecord } from "./types";
export function getClaimCitations(id: string): Promise<CitationRecord[]> {
  return rows<CitationRecord>(
    `WITH cited AS MATERIALIZED (
       SELECT stance,locator,assertion_id,source_id FROM api.filing_evidence WHERE assertion_id=$1
     ), documents AS MATERIALIZED (SELECT * FROM api.source WHERE id=ANY(ARRAY(SELECT source_id FROM cited)))
     SELECT e.stance,e.locator,e.assertion_id,e.source_id,s.* FROM cited e JOIN documents s ON s.id=e.source_id /* metric:citation_order */ ORDER BY e.stance,s.id`,
    [id], "claim_citations",
  );
}
