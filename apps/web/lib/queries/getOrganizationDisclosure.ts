import { rows } from "./client";

export type TimingEvidence = {source_id:string; locator:string; filing_time:string|null; site_time:string|null};
export type DisclosureFact = {
  snapshot:"chosen"|"current"; fact:string; unit:string; value:string|null;
  evidence:TimingEvidence[];
};
export async function getOrganizationDisclosure(id:string, day:string): Promise<DisclosureFact[]> {
  return rows<DisclosureFact>(`WITH facts AS MATERIALIZED (SELECT * FROM api.organization_disclosure($1,$2::date)),
    formatted AS (
      SELECT snapshot,fact,unit,CASE WHEN fact NOT IN ('spending','receipts') THEN value END label,
        value,source_id,locator,filing_time,site_time FROM facts
    )
    SELECT snapshot,fact,unit,CASE WHEN fact IN ('spending','receipts') THEN
      CASE WHEN bool_and(value IS NOT NULL) THEN (/* metric:disclosure_timing */ sum(CASE WHEN fact IN ('spending','receipts') THEN value::numeric END))::text END ELSE label END value,
      jsonb_agg(jsonb_build_object('source_id',source_id,'locator',locator,'filing_time',filing_time,'site_time',site_time)
        /* metric:disclosure_timing */ ORDER BY source_id,locator) evidence
    FROM formatted GROUP BY snapshot,fact,unit,label /* metric:disclosure_timing */ ORDER BY fact,unit,snapshot,label`, [id,day], "organization_disclosure");
}
