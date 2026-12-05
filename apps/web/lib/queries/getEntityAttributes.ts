import { rows } from "./client";
import type { SourcePointer } from "./types";
export type EntityAttribute = SourcePointer & {
  attribute_id: string;
  entity_id: string;
  attribute: string;
  series: string;
  revision: number;
  value: string;
  statement: string;
  locator: string;
  is_current: boolean;
};
export function getEntityAttributes(
  scope: "entity" | "source",
  id: string,
): Promise<EntityAttribute[]> {
  const column = scope === "entity" ? "entity_id" : "source_id";
  return rows(
    `SELECT id AS attribute_id,entity_id,attribute,coalesce(institution_name,series) AS series,revision,value,statement,source_id,locator,classification,is_current
    FROM api.entity_attribute WHERE ${column}=$1 /* metric:attribute_order */ ORDER BY entity_id,attribute,series,is_current DESC,revision DESC`,
    [id],
  );
}
