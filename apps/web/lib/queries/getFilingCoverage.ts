import { rows } from "./client";

export async function getFilingCoverage(): Promise<string|null> {
  const [coverage] = await rows<{day:string|null}>(`SELECT (/* metric:disclosure_timing */ max(
    coalesce((publisher_filed_at AT TIME ZONE 'UTC')::date,CASE WHEN filing_period ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' THEN filing_period::date END)))::text AS day
    FROM api.filing_clock`);
  return coverage.day;
}
