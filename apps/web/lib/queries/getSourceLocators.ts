import { rows } from "./client";
import { getCurrentWatchIndex } from "./getCurrentWatchIndex";

export async function getSourceLocators(
  sourceId: string,
  assertions: string[],
): Promise<{ source_id: string; locator: string }[]> {
  const index = await getCurrentWatchIndex();
  try {
    const source = sourceId.toLowerCase();
    if (index?.statement("basisOnlySource").get(source)) {
      const claims = assertions.map(id => id.toLowerCase());
      return index.statement("filingBasisLocators").all({source, claims:JSON.stringify(claims)})
        .map(row => ({source_id:String(row.source_id), locator:String(row.locator)}));
    }
  } finally {
    index?.close();
  }
  return rows(
    "SELECT DISTINCT source_id,locator FROM api.filing_evidence WHERE source_id=$1 AND assertion_id=ANY($2::uuid[]) /* metric:citation_order */ ORDER BY locator",
    [sourceId, assertions],
  );
}
