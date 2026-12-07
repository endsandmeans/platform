import { rows } from "./client";
import type { SourceRecord } from "./types";
export function getEntitySources(id: string, relatedSources?: string[]): Promise<SourceRecord[]> {
  const attached = "SELECT source_id FROM api.entity_source WHERE entity_id=$1";
  const typed = relatedSources ? "SELECT unnest($2::uuid[])" : `
    SELECT source_id FROM api.stated_objective WHERE entity_id=$1
    UNION SELECT source_id FROM api.recorded_outcome WHERE entity_id=$1 AND is_current
    UNION SELECT source_id FROM api.beneficiary_statement WHERE $1 IN (beneficiary_id,from_id) AND is_current`;
  return rows<SourceRecord>(
    `WITH candidates AS MATERIALIZED (${attached} UNION ${typed})
    SELECT s.*,s.id AS source_id FROM api.source s WHERE s.id=ANY(ARRAY(SELECT source_id FROM candidates))
    /* metric:document_order */ ORDER BY s.publisher,s.source_key,s.version DESC LIMIT 50`,
    relatedSources ? [id,relatedSources] : [id], relatedSources ? "entity_sources_with_profile_records" : "entity_sources",
  );
}
