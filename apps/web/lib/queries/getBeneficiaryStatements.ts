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
export function getBeneficiaryStatements(
  scope: "entity" | "source",
  id: string,
): Promise<BeneficiaryStatement[]> {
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
