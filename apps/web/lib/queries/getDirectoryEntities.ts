import { currentTypeEvidence } from "./fragments";
import { rows } from "./client";
import type { Entity } from "../research";
export function getDirectoryEntities(sourceId?: string): Promise<Entity[]> {
  // Resolve the source projections once before looking up the visible entities.
  const sourceSubjects = `WHERE e.id=ANY(ARRAY(
    SELECT entity_id FROM api.entity_attribute WHERE source_id=$1
    UNION ALL SELECT entity_id FROM api.objective_source_entry WHERE source_id=$1
    UNION ALL SELECT entity_id FROM api.recorded_outcome WHERE source_id=$1
    UNION ALL SELECT unnest(ARRAY[beneficiary_id,from_id]) FROM api.beneficiary_statement WHERE source_id=$1
  ))`;
  return rows<Entity>(
    `SELECT e.*, e.name_source_id AS source_id,e.name_classification AS classification,e.name_attribute_id AS attribute_id,
      ${currentTypeEvidence} AS type_evidence FROM api.entity e ${sourceId ? sourceSubjects : ""}
      /* metric:name_order */ ORDER BY e.name,e.id ${sourceId ? "" : "LIMIT 12"}`,
    sourceId ? [sourceId] : [],
  );
}
