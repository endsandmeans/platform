import { rows } from "./client";
import { filterArgs, type Params } from "../research";
import type { SourcePointer } from "./types";

export type AttributeValue = {
  coverage: {from:string|null; to:string|null; category:string|null; place:string|null; role:string|null};
  entity_id: string; entity_name: string; org_class: string; jurisdiction: string;
  fact: string; unit: string; value: string | null; population: string; placement:string|null;
  quartiles:string[]|null; evidence:SourcePointer[];
};
export async function getOrganizationComparison(targets: string[], params: Params = {}): Promise<AttributeValue[]> {
  if (!targets.length) return [];
  const [category,from,to,place,role] = filterArgs(params);
  const records = await rows<Omit<AttributeValue,"coverage">>(
    "SELECT * FROM api.organization_comparison($1::uuid[],$2,$3::date,$4::date,$5,$6)",
    [[...new Set(targets)], ...filterArgs(params)], "organization_comparison"
  );
  return records.map(row => ({...row, coverage:{from,to,category,place,role}}));
}
