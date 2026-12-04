import { rows } from "./client";
export function getSourceLocators(
  sourceId: string,
  assertions: string[],
): Promise<{ source_id: string; locator: string }[]> {
  return rows(
    "SELECT DISTINCT source_id,locator FROM api.evidence WHERE source_id=$1 AND assertion_id=ANY($2::uuid[]) /* metric:citation_order */ ORDER BY locator",
    [sourceId, assertions],
  );
}
