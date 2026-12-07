import { gunzipSync } from "node:zlib";
import type { Edge } from "../research";
import { collectPageEntityIds, rows } from "./client";
import { getCurrentWatchIndex } from "./getCurrentWatchIndex";
import type { TransferFilingFields } from "./getDiagramTransfers";
import type { ProfileRecords } from "./getSyntheticOrganizationProfileRecords";
import type { Documentation, EntityTransferTotal } from "./types";

type ProfileEdge = Omit<Edge, "documentation"> & {clocks: {source_id: string; period: string | null}[]};

function unpack<T>(payload: unknown): T {
  if (!(payload instanceof Uint8Array)) throw new Error("Invalid compiled profile record");
  return JSON.parse(gunzipSync(payload).toString("utf8")) as T;
}

export async function getCompiledProfileRecords(id: string): Promise<{ current: boolean; records?: ProfileRecords }> {
  const index = await getCurrentWatchIndex();
  if (!index) return { current: false };
  let edges: ProfileEdge[];
  let totals: EntityTransferTotal[];
  let transferFields: TransferFilingFields[];
  try {
    if (!index.statement("profileRelationshipCoverage").get()) return { current: true };
    const records = index.statement("profileRelationshipEdges").all(id);
    edges = records.map(row => unpack<ProfileEdge>(row.edge));
    totals = index.statement("profileRelationshipTotals").all(id)
      .map(row => unpack<EntityTransferTotal>(row.payload));
    transferFields = records.flatMap(row => row.diagram === null ? [] : [unpack<TransferFilingFields>(row.diagram)]);
  } finally {
    index.close();
  }
  const clocks = edges.map(({id,clocks}) => ({id,clocks}));
  const docs = await rows<{id: string; documentation: Documentation}>(`
    WITH edges AS (SELECT jsonb_array_elements($1::jsonb) AS record)
    SELECT (e.record->>'id')::uuid AS id,
      api.documentation_age(e.record->'clocks',api.documentation_day(),p.older_after_days,p.version) documentation
    FROM edges e CROSS JOIN api.relationship_age_policy p
  `,[JSON.stringify(clocks)]);
  const documentation = new Map(docs.map(row => [row.id,row.documentation]));
  const result = {
    edges: edges.map(({clocks: _clocks,...edge}) => ({...edge,documentation:documentation.get(edge.id)!})),
    totals,
    transfer_fields: transferFields,
  };
  collectPageEntityIds(result);
  return { current: true, records: result };
}
