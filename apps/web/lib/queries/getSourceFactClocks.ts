import { getCurrentWatchIndex } from "./getCurrentWatchIndex";
import { rows } from "./client";
export type SourceFactClock = {
  fact_key:string; locator:string; publisher_filed_at:Date|null;
  filing_period:string|null; first_published_at:Date|null;
};
export async function getSourceFactClocks(sourceId:string):Promise<SourceFactClock[]> {
  const index = await getCurrentWatchIndex();
  try {
    const source = sourceId.toLowerCase();
    if (index?.statement("completeClockSource").get(source)) {
      return index.statement("sourceFactClocks").all(source).map(row => ({
        fact_key: String(row.fact_key), locator: String(row.locator),
        publisher_filed_at: row.publisher_filed_at === null ? null : new Date(String(row.publisher_filed_at)),
        filing_period: row.filing_period === null ? null : String(row.filing_period),
        first_published_at: row.first_published_at === null ? null : new Date(String(row.first_published_at)),
      }));
    }
  } finally {
    index?.close();
  }
  return rows<SourceFactClock>(`SELECT fact_key,locator,publisher_filed_at,filing_period,first_published_at
    FROM api.filing_fact_clock WHERE source_id=$1 /* metric:disclosure_timing */ ORDER BY locator,fact_key`,
    [sourceId], "source_fact_clocks");
}
