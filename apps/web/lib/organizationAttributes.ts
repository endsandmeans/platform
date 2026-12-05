import catalog from "../ui/metric-registry.json";
import { copy } from "../ui/copy";
import { display } from "../ui/format";
import type { AttributeValue } from "./queries/getOrganizationComparison";

export const attributePolicy = catalog.organization_attributes["2"].parameters;
export const attributeKeys = attributePolicy.rows;
export type AttributeKey = keyof typeof copy.organizationAttributeLabels;
export const rowsForOrganization = (id: string, rows: AttributeValue[]) => rows.filter(row => row.entity_id === id);

export function attributeText(row: Pick<AttributeValue, "fact" | "unit" | "value">) {
  if (row.value === null) return copy.notCollectedAttribute;
  if (row.fact === "top_source_share") return display.number(row.value) + "%";
  if (row.fact === "receipts" || row.fact === "spending") return display.currency(row.value,row.unit,copy.noKnownAmount);
  if (row.fact === "age_at_first_spending") return copy.ageDays(display.number(row.value));
  if (row.fact === "committee_layers" || row.fact === "shared_infrastructure") return display.number(row.value);
  return row.value;
}
