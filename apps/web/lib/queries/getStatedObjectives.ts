import { rows } from "./client";
import type { SourcePointer } from "./types";

export type StatedObjective = SourcePointer & {
  entity_id: string;
  name: string;
  objective_ordinal: string;
  locator: string;
  statement: string;
  form: "quotation" | "code" | "not_disclosed";
  quotation: string | null;
  code: string | null;
  label: string | null;
  definition: string | null;
};

export function getStatedObjectives(
  scope: "entity" | "source",
  id: string,
): Promise<StatedObjective[]> {
  const column = scope === "source" ? "o.source_id" : "o.entity_id";
  const records = scope === "source"
    ? "SELECT * FROM api.objective_source_entry"
    : "SELECT * FROM api.stated_objective";
  return rows(
    `SELECT o.*,o.ordinal::text AS objective_ordinal,e.name,
      api.entry_statement('objective_'||o.form,jsonb_build_object('quotation',o.quotation,'code',o.code,'label',o.label)) AS statement
    FROM (${records}) o JOIN api.entity e ON (e.dataset,e.id)=(o.dataset,o.entity_id)
    WHERE ${column}=$1 /* metric:source_entry_order */ ORDER BY o.source_id,o.ordinal`,
    [id],
  );
}
