import methods from "../../ui/metric-registry.json";
import type { MechanismId } from "../mechanismMethods";
import type { MechanismLabel } from "./getMechanismLabels";
import { rows } from "./client";
import type { SourcePointer } from "./types";

type Summary = {
  counts: Partial<Record<MechanismId, string>>;
  page: string[];
  ledger: (Omit<MechanismLabel, "scope_count" | "evidence"> & {
    evidence: (SourcePointer | SourcePointer[])[];
  })[];
};

type PatternRequest = {
  method?: MechanismId;
  after?: string;
  targets?: string[];
  populationCounts?: Summary["counts"];
};

export async function getPublicMixedPatterns(
  {method, after, targets = [], populationCounts}: PatternRequest = {},
): Promise<{counts: Summary["counts"]; page:string[]; ledger:MechanismLabel[]}> {
  const [record] = await rows<{summary: Summary}>(
    "SELECT api.public_mixed_pattern_summary($1::uuid[],$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) AS summary",
    [
      targets, method ?? null, after ?? null,
      methods.recent_formation["1"].parameters.maximumDays,
      methods.single_source_committee["1"].parameters.minimumPercent,
      methods.multi_step_chain["1"].parameters.minimumSteps,
      methods.post_election_disclosure["1"].parameters.minimumDaysAfter,
      methods.pass_through_spending["1"].parameters.minimumReceiptPercent,
      methods.pass_through_spending["1"].parameters.minimumSpendingPercent,
      methods.pass_through_spending["1"].parameters.maximumDays,
      populationCounts !== undefined,
    ], undefined, "edition",
  );
  const { counts, page, ledger } = record.summary;
  return {
    counts, page,
    ledger: ledger
      .map(label => ({ ...label, evidence: label.evidence.flat(),
        scope_count: (populationCounts ?? counts)[label.method] ?? "0" })),
  };
}
