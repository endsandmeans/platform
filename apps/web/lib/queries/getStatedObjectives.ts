import { rows } from "./client";
import type { SourcePointer } from "./types";

export type StatedObjective = SourcePointer & {
  entity_id: string;
  name: string;
  objective_ordinal: string;
  locator: string;
  statement: string;
  source_entry: boolean;
  form: "quotation" | "code" | "not_disclosed";
  quotation: string | null;
  code: string | null;
  label: string | null;
  definition: string | null;
};

// A list of entity ids returns every listed entity's objectives in one read.
export function getStatedObjectives(
  scope: "entity" | "source",
  id: string | readonly string[],
  subjects: readonly string[] = [],
): Promise<StatedObjective[]> {
  if (scope === "entity" && !id.length) return Promise.resolve([]);
  const source = scope === "source";
  const scopeIds = typeof id === "string" ? [id] : id;
  const ids = [...new Set(source ? subjects : scopeIds)];
  const records = `SELECT c.*,false AS source_entry FROM api.stated_objective c WHERE c.entity_id=ANY($1::uuid[])`;
  const archive = `SELECT a.*,true AS source_entry FROM api.objective_source_entry a WHERE a.source_id=ANY($2::uuid[])`;
  const fields = `SELECT o.*,o.ordinal::text AS objective_ordinal,e.name,
     api.entry_statement('objective_'||o.form,jsonb_build_object('quotation',o.quotation,'code',o.code,'label',o.label)) AS statement`;
  const directory = `JOIN api.entity e ON (e.dataset,e.id)=(o.dataset,o.entity_id)
     /* metric:source_entry_order */ ORDER BY o.source_id,o.ordinal`;
  // Resolve the filing's objective rows before expanding the entity directory.
  const query = source
    ? `WITH objectives AS MATERIALIZED (${records} UNION ALL ${archive})
       ${fields} FROM objectives o ${directory}`
    : `${fields} FROM (${records}) o ${directory}`;
  return rows(query, source ? [ids, scopeIds] : [ids]);
}
