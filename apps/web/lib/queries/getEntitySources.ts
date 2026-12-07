import { rows } from "./client";
import type { SourceRecord } from "./types";
const sourceRecords = "SELECT s.*,s.id AS source_id FROM api.source s";
const sourceOrder = "/* metric:document_order */ ORDER BY s.publisher,s.source_key,s.version DESC LIMIT 50";

export function getEntitySources(id: string, relatedSources?: string[], attachedSourceIds?: string[]): Promise<SourceRecord[]> {
  if (relatedSources && attachedSourceIds) {
    const sourceIds = [...new Set([...attachedSourceIds, ...relatedSources])];
    return rows<SourceRecord>(`${sourceRecords} WHERE s.id=ANY($1::uuid[]) ${sourceOrder}`,
      [sourceIds], "entity_sources_from_compiled_membership");
  }
  const attached = "SELECT source_id FROM api.entity_source WHERE entity_id=$1";
  const typed = relatedSources ? "SELECT unnest($2::uuid[])" : `
    SELECT source_id FROM api.stated_objective WHERE entity_id=$1
    UNION SELECT source_id FROM api.recorded_outcome WHERE entity_id=$1 AND is_current
    UNION SELECT source_id FROM api.beneficiary_statement WHERE $1 IN (beneficiary_id,from_id) AND is_current`;
  return rows<SourceRecord>(
    `WITH candidates AS MATERIALIZED (${attached} UNION ${typed})
     ${sourceRecords} WHERE s.id=ANY(ARRAY(SELECT source_id FROM candidates)) ${sourceOrder}`,
    relatedSources ? [id,relatedSources] : [id], relatedSources ? "entity_sources_with_profile_records" : "entity_sources",
  );
}
