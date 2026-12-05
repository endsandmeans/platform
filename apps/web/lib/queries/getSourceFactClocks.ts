import { rows } from "./client";
export type SourceFactClock = {
  fact_key:string; locator:string; publisher_filed_at:Date|null;
  filing_period:string|null; first_published_at:Date|null;
};
export function getSourceFactClocks(sourceId:string):Promise<SourceFactClock[]> {
  return rows<SourceFactClock>(`SELECT fact_key,locator,publisher_filed_at,filing_period,first_published_at
    FROM api.fact_clock WHERE source_id=$1 /* metric:disclosure_timing */ ORDER BY locator,fact_key`,[sourceId], "source_fact_clocks");
}
