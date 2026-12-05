import { rows } from "./client";
import { filterArgs, param, type Params } from "../research";
import { attributeKeys } from "../organizationAttributes";
import type { AttributeValue } from "./getOrganizationComparison";

const pageSize = 40;
type OrderedAttribute = {
  fact: string; page: number; kind: string; jurisdiction: string;
  more: boolean; records: AttributeValue[];
};
export async function getOrderedOrganizationAttribute(params: Params): Promise<OrderedAttribute|null> {
  const fact = param(params,"attribute");
  const kind = param(params,"org_class");
  const jurisdiction = param(params,"jurisdiction");
  const page = Number(param(params,"page") || "1");
  if (!attributeKeys.includes(fact) || !kind || !jurisdiction || !Number.isSafeInteger(page) || page < 1 || page > 25000) return null;
  const args = filterArgs(params);
  const [category,from,to,place,role] = args;
  const records = await rows<Omit<AttributeValue,"coverage">>(
    `WITH targets AS MATERIALIZED (SELECT id FROM api.organization_class WHERE org_class=$6),
      facts AS MATERIALIZED (SELECT * FROM api.organization_comparison(ARRAY(SELECT id FROM targets),$1,$2,$3,$4,$5))
      SELECT * FROM facts WHERE fact=$7 AND jurisdiction=$8 AND unit=$9 AND value IS NOT NULL
      /* metric:organization_attributes */ ORDER BY CASE WHEN placement IS NOT NULL THEN value::numeric END, value COLLATE "C",entity_id,evidence::text
      LIMIT $10 OFFSET $11`,
    [...args,kind,fact,jurisdiction,param(params,"unit"),pageSize+1,(page-1)*pageSize]
  );
  return {fact, page, kind, jurisdiction, more:records.length>pageSize,
    records:records.slice(0,pageSize).map(row=>({...row,coverage:{category,from,to,place,role}}))};
}
