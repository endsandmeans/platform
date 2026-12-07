import { withFocusComparisons } from "../focusComparisons";
import { getDiagramTransfers, type TransferFilingFields } from "./getDiagramTransfers";
import { rows } from "./client";
import type { Edge } from "../research";
import { edgeSelect } from "./fragments";
export async function getEntityRelationships(
  id: string, selected?: Edge[], profileFields?: TransferFilingFields[],
): Promise<Edge[]> {
  const edges = selected ?? await rows<Edge>(
    edgeSelect + " WHERE r.subject=$1 OR r.object=$1 /* metric:record_order */ ORDER BY r.id LIMIT 50",
    [id], "entity_relationships",
  );
  return withFocusComparisons(await getDiagramTransfers(edges,{},profileFields),{},selected !== undefined);
}
