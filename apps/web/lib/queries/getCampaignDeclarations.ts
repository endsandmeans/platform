import { rows } from "./client";
import type { SourcePointer } from "./types";
export type CampaignDeclaration = SourcePointer & {
  declaration: string;
  locator: string;
};
export function getCampaignDeclarations(
  id: string,
): Promise<CampaignDeclaration[]> {
  return rows(
    `SELECT source_id,declaration,locator FROM api.campaign_declaration WHERE entity_id=$1 ORDER BY source_id`,
    [id],
  );
}
