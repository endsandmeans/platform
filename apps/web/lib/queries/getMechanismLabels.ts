import methods from "../../ui/metric-registry.json";
import type { MechanismId } from "../mechanismMethods";
import { filterArgs, type Params } from "../research";
import { rows } from "./client";
import type { SourcePointer } from "./types";

export type { MechanismId } from "../mechanismMethods";
export type MechanismLabel = {
  entity_id: string;
  method: MechanismId;
  unit: string;
  observed: string;
  evidence: SourcePointer[];
  scope_count: string;
};
type DatabaseLabel = Omit<MechanismLabel, "evidence"> & {
  evidence: (SourcePointer | SourcePointer[])[];
};

// Only the unfiltered edition is shared. Filtered queries leave no request history.
let unfiltered: { edition: string; labels: Promise<MechanismLabel[]> } | undefined;

export async function getMechanismLabels(
  ids: string[], params: Params, edition: string,
): Promise<MechanismLabel[]> {
  if (!ids.length) return [];
  const scope = filterArgs(params);
  const load = async (targets: string[] | null) => {
    const records = await rows<DatabaseLabel>(
      "SELECT * FROM api.organization_mechanisms($1::uuid[],$2,$3::date,$4::date,$5,$6,$7,$8,$9,$10)",
      [
        targets, ...scope,
        methods.recent_formation["1"].parameters.maximumDays,
        methods.single_source_committee["1"].parameters.minimumPercent,
        methods.multi_step_chain["1"].parameters.minimumSteps,
        methods.post_election_disclosure["1"].parameters.minimumDaysAfter,
      ], "organization_mechanisms",
    );
    return records.map(row => ({ ...row, evidence: row.evidence.flat() }));
  };
  if (scope.some(Boolean) || !edition) return load(ids);
  if (unfiltered?.edition !== edition) {
    const current = { edition, labels: load(null) };
    unfiltered = current;
    current.labels.catch(() => {
      if (unfiltered === current) unfiltered = undefined;
    });
  }
  const visible = new Set(ids);
  return (await unfiltered.labels).filter(row => visible.has(row.entity_id));
}
