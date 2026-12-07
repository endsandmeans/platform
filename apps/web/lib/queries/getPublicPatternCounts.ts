import { optionalCalculation } from "./client";
import { demo } from "../dataset";
import type { PublicEntryIndex } from "./getCompiledPublicEntry";
import { mechanismMethods, type MechanismId } from "../mechanismMethods";
import { getPublicMixedPatterns } from "./getPublicMixedPatterns";
import { getPublicSingleSourcePopulation } from "./getPublicSingleSourcePopulation";
import { editionValue } from "../fundingEdition";

type MixedCounts = Awaited<ReturnType<typeof getPublicMixedPatterns>>["counts"];
const mixedCounts = editionValue<MixedCounts>();
const loadMixedCounts = async () => (await getPublicMixedPatterns()).counts;

export async function getPublicPatternCounts(
  edition: string, index?: PublicEntryIndex, loadCounts: () => Promise<MixedCounts> = loadMixedCounts,
): Promise<{method:MechanismId;count:string}[] | undefined> {
  if (!demo) return [];
  return optionalCalculation(async () => {
    const certified = index ? null : await getPublicSingleSourcePopulation();
    const counts = index ? new Map(Object.entries(index.counts)) :
      certified ? new Map<MechanismId,string>([["single_source_committee",String(certified.length)]]) :
      new Map(Object.entries(edition ? await mixedCounts(edition,loadCounts) : await loadCounts()));
    return mechanismMethods.map(method => ({method,count:counts.get(method) ?? "0"}))
      /* metric:public_pattern_frequency */.sort((a,b) => {
        const difference = BigInt(b.count) - BigInt(a.count);
        if (difference !== BigInt(0)) return difference > BigInt(0) ? 1 : -1;
        return a.method.localeCompare(b.method,"en");
      });
  });
}
