import { rows } from "./client";
import type { SourcePointer } from "./types";

export type StatedObjective = SourcePointer & {
  entity_id: string;
  name: string;
  objective_ordinal: string;
  locator: string;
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
  const view = scope === "source" ? "api.objective_source_entry" : "api.stated_objective";
  return rows(
    `SELECT o.*,o.ordinal::text AS objective_ordinal,e.name
    FROM ${view} o JOIN api.entity e ON (e.dataset,e.id)=(o.dataset,o.entity_id)
    WHERE ${column}=$1 ORDER BY o.source_id,o.ordinal`,
    [id],
  );
}
