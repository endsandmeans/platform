import { rows } from "./client";
import type { Documentation, SourcePointer } from "./types";
export type CampaignDeclaration = SourcePointer & {
  documentation: Documentation;
  declaration: string;
  locator: string;
};
export function getCampaignDeclarations(
  id: string,
): Promise<CampaignDeclaration[]> {
  return rows(
    `SELECT source_id,d.documentation,api.entry_statement('campaign_declaration',jsonb_build_object('declaration',declaration)) AS declaration,locator FROM api.campaign_declaration JOIN api.source_documentation d USING(source_id) WHERE entity_id=$1 /* metric:declaration_order */ ORDER BY source_id`,
    [id],
  );
}
