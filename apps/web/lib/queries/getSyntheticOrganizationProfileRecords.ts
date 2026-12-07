import registry from "../../ui/metric-registry.json";
import { optionalCalculation, rows } from "./client";
import { profileDiagramScope, type Edge } from "../research";
import type { EntityTransferTotal } from "./types";
import type { TransferFilingFields } from "./getDiagramTransfers";
import { getCompiledProfileRecords } from "./getCompiledProfileRecords";
import type { ComparisonRecord } from "./getOrganizationComparison";
import type { LiveDiagramBasis } from "./getSyntheticProfileDiagramInputs";

type LiveProfileAnalysis = { comparison: ComparisonRecord[]; diagram: LiveDiagramBasis[] };
export type ProfileRecords = {
  edges: Edge[];
  totals: EntityTransferTotal[];
  transfer_fields: TransferFilingFields[];
  analysis?: LiveProfileAnalysis;
};

export async function getSyntheticOrganizationProfileRecords(id: string): Promise<ProfileRecords | undefined> {
  const { current, records: compiled } = await getCompiledProfileRecords(id);
  if (compiled) return compiled;
  const [records] = await rows<ProfileRecords>(
    "SELECT * FROM api.synthetic_organization_profile_records($1::uuid)", [id],
  );
  if (!records || current) return records;
  const { payers, currencies } = profileDiagramScope(records.edges);
  if (!payers.length) return records;
  const { divisions } = registry.transfer_diagram["1"].parameters;
  const analysis = await optionalCalculation(async () => {
    const [result] = await rows<LiveProfileAnalysis>(
      "SELECT * FROM api.synthetic_profile_analysis($1::uuid,$2::uuid[],$3::text[],$4,$5)",
      [id,payers,currencies,1 / divisions,2 / divisions],
      "synthetic_profile_analysis",
    );
    return result;
  });
  return { ...records, analysis };
}
