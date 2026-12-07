import { editionValue, fundingEdition } from "../fundingEdition";
import { getCompiledOrganizationComparison } from "./getCompiledOrganizationComparison";
import { getFundingEditionTransfers } from "./getFundingEditionTransfers";
import { rows } from "./client";
import { filterArgs, type Params } from "../research";
import type { SourcePointer } from "./types";

export type AttributeValue = {
  coverage: {from:string|null; to:string|null; category:string|null; place:string|null; role:string|null};
  entity_id: string; entity_name: string; org_class: string; jurisdiction: string;
  fact: string; unit: string; value: string | null; population: string; placement:string|null;
  quartiles:(number|string)[]|null; evidence:SourcePointer[];
};
export type ComparisonRecord = Omit<AttributeValue, "coverage">;
const fundedAttributes = editionValue<AttributeValue[]>();

export async function getOrganizationComparison(
  targets: string[], params: Params = {}, syntheticProfile = false,
  liveComparison?: ComparisonRecord[],
): Promise<AttributeValue[]> {
  if (!targets.length) return [];
  const [category,from,to,place,role] = filterArgs(params);
  const ids = [...new Set(targets)];
  if (![category,from,to,place,role].some(Boolean)) {
    if (syntheticProfile && liveComparison) {
      return liveComparison.map(row => ({ ...row, coverage: {from,to,category,place,role} }));
    }
    const compiled = await getCompiledOrganizationComparison(ids);
    if (compiled) return compiled.map(row => ({...row, coverage:{from,to,category,place,role}}));
    if (syntheticProfile) return load(ids, "page", true);
  }
  const edition = fundingEdition(params, typeof params.data_version === "string" ? params.data_version : "");
  if (edition) {
    const population = await getFundingEditionTransfers(edition);
    if (population && ids.every(id => population.entities.includes(id))) {
      const attributes = await fundedAttributes(edition, () => load(population.entities, "edition"));
      return attributes.filter(row => ids.includes(row.entity_id));
    }
  }
  return load(ids, "page");

  async function load(subjects: string[], identifierScope: "page" | "edition", profileBasis = false) {
    const records = profileBasis ? await rows<ComparisonRecord>(
      "SELECT * FROM api.synthetic_profile_comparison($1::uuid[],NULL,NULL,NULL,NULL,NULL)",
      [subjects], "synthetic_profile_comparison", identifierScope,
    ) : await rows<ComparisonRecord>(
      "SELECT * FROM api.organization_comparison($1::uuid[],$2,$3::date,$4::date,$5,$6)",
      [subjects, category, from, to, place, role], "organization_comparison", identifierScope,
    );
    return records.map(row => ({...row, coverage:{from,to,category,place,role}}));
  }
}
