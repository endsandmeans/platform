import { editionValue, fundingEdition } from "../fundingEdition";
import { demo } from "../dataset";
import { getCompiledMechanismLabels } from "./getCompiledMechanismLabels";
import { getFundingEditionTransfers } from "./getFundingEditionTransfers";
import { getPublicMixedPatterns } from "./getPublicMixedPatterns";
import { getPublicPatternCounts } from "./getPublicPatternCounts";
import { getPublishedDataVersion } from "./getPublishedDataVersion";
import methods from "../../ui/metric-registry.json";
import type { MechanismId } from "../mechanismMethods";
import { filterArgs, type Params } from "../research";
import { collectPageEntityIds, rows } from "./client";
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

// The unfiltered edition and bounded built-in funding edition have separate results.
let unfiltered: { edition: string; labels: Promise<MechanismLabel[]> } | undefined;

const fundedLabels = editionValue<MechanismLabel[]>();
const patternBatchSize = 25;

async function readPatternEvidence(
  targets: string[], counts: Awaited<ReturnType<typeof getPublicMixedPatterns>>["counts"],
  firstBatch?: MechanismLabel[],
): Promise<MechanismLabel[]> {
  const labels = firstBatch ?? [];
  for (let start = firstBatch ? patternBatchSize : 0; start < targets.length; start += patternBatchSize) {
    // Stay within the query's target cap and keep evidence in the current snapshot.
    const {ledger} = await getPublicMixedPatterns({targets:targets.slice(start,start + patternBatchSize),populationCounts:counts});
    labels.push(...ledger);
  }
  collectPageEntityIds(labels);
  return labels;
}

export async function getMechanismLabels(
  ids: string[] | null, params: Params, edition: string, syntheticScope?: "profile" | "race",
): Promise<MechanismLabel[]> {
  if (ids?.length === 0) return [];
  const scope = filterArgs(params);
  if (demo && ids && !scope.some(Boolean)) {
    const compiled = await getCompiledMechanismLabels(ids);
    if (compiled) return compiled;
    if (syntheticScope) {
      const targets = [...new Set(ids)] /* metric:pattern_organization_order */.sort();
      if (syntheticScope === "race") {
        // The race has its own savepoint for labels. Let the deadline end
        // that calculation before a retry can delay the rest of the page.
        const {counts, ledger} = await getPublicMixedPatterns({targets:targets.slice(0,patternBatchSize)});
        return readPatternEvidence(targets, counts, ledger);
      }
      const edition = await getPublishedDataVersion();
      let firstBatch: MechanismLabel[] | undefined;
      let attemptedCombinedRead = false;
      let population = await getPublicPatternCounts(edition, undefined, async () => {
        attemptedCombinedRead = true;
        const {counts, ledger} = await getPublicMixedPatterns({targets:targets.slice(0,patternBatchSize)});
        firstBatch = ledger;
        return counts;
      });
      if (!population && attemptedCombinedRead) {
        firstBatch = undefined;
        population = await getPublicPatternCounts(edition);
      }
      if (population) {
        const counts = Object.fromEntries(population.map(({method,count}) => [method,count]));
        return readPatternEvidence(targets, counts, firstBatch);
      }
    }
  }
  const load = async (targets: string[] | null, identifierScope: "page" | "edition" = "page") => {
    if (demo && targets === null && !scope.some(Boolean)) {
      const [eligibility] = await rows<{possible:boolean}>("SELECT api.public_mechanisms_possible() AS possible");
      if (eligibility?.possible === false) return [];
    }
    const records = await rows<DatabaseLabel>(
      "SELECT * FROM api.organization_mechanisms($1::uuid[],$2,$3::date,$4::date,$5,$6,$7,$8,$9,$10,$11,$12,$13)",
      [
        targets, ...scope,
        methods.recent_formation["1"].parameters.maximumDays,
        methods.single_source_committee["1"].parameters.minimumPercent,
        methods.multi_step_chain["1"].parameters.minimumSteps,
        methods.post_election_disclosure["1"].parameters.minimumDaysAfter,
        methods.pass_through_spending["1"].parameters.minimumReceiptPercent,
        methods.pass_through_spending["1"].parameters.minimumSpendingPercent,
        methods.pass_through_spending["1"].parameters.maximumDays,
      ], "organization_mechanisms", identifierScope,
    );
    return records.map(row => ({ ...row, evidence: row.evidence.flat() }));
  };
  if (ids && fundingEdition(params, edition)) {
    const population = await getFundingEditionTransfers(edition);
    if (population) {
      if (ids.every(id => population.entities.includes(id))) {
        const labels = await fundedLabels(edition, () => load(population.entities, "edition"));
        const requested = new Set(ids);
        return labels.filter(row => requested.has(row.entity_id));
      }
    }
  }
  if (scope.some(Boolean) || !edition) return load(ids);
  if (unfiltered?.edition !== edition) {
    const current = { edition, labels: load(null, "edition") };
    unfiltered = current;
    current.labels.catch(() => {
      if (unfiltered === current) unfiltered = undefined;
    });
  }
  if (!ids) return unfiltered.labels;
  const visible = new Set(ids);
  return (await unfiltered.labels).filter(row => visible.has(row.entity_id));
}
