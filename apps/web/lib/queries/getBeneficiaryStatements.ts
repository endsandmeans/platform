import { rows } from "./client";
import type { Documentation, SourcePointer } from "./types";
export type BeneficiaryStatement = SourcePointer & {
  documentation: Documentation;
  ordinal: string;
  locator: string;
  statement: string;
  predicate: string;
  publisher: string;
  source_kind: string;
};
export type CompiledBeneficiaryStatement = Omit<BeneficiaryStatement, "documentation"> & {
  source_id: string;
  period: string | null;
};

export async function getBeneficiaryStatements(
  scope: "entity" | "source",
  id: string,
  compiled?: CompiledBeneficiaryStatement[] | null,
): Promise<BeneficiaryStatement[]> {
  if (scope === "entity" && compiled) {
    if (!compiled.length) return [];
    const clocks = new Map(compiled.map(({source_id, period}) => [source_id, period]));
    const docs = await rows<{source_id: string; documentation: Documentation}>(`
      WITH filings AS (SELECT jsonb_array_elements($1::jsonb) AS record)
      SELECT f.record->>'source_id' AS source_id, api.documentation_age(
        jsonb_build_array(f.record),
        api.documentation_day(),p.older_after_days,p.version) documentation
      FROM filings f CROSS JOIN api.relationship_age_policy p
    `, [JSON.stringify(Array.from(clocks, ([source_id, period]) => ({source_id, period})))]);
    const documentation = new Map(docs.map(row => [row.source_id,row.documentation]));
    if (documentation.size === clocks.size) {
      return compiled.map(({period: _period, ...record}) =>
        ({...record, documentation: documentation.get(record.source_id)!}));
    }
  }
  const where =
    scope === "entity"
      ? "$1 IN (beneficiary_id,from_id) AND is_current"
      : "source_id=$1";
  return rows(
    `SELECT source_id,d.documentation,ordinal::text,locator,api.entry_statement('beneficiary',jsonb_build_object('quotation',statement)) AS statement,predicate,publisher,source_kind,classification
    FROM api.beneficiary_statement JOIN api.source_documentation d USING(source_id) WHERE ${where} /* metric:source_entry_order */ ORDER BY source_id,ordinal`,
    [id],
  );
}
