import { inSnapshot, rows } from "./client";
import { demo } from "../dataset";
import { getCompiledProfileDisclosureHistory } from "./getCompiledProfileDisclosureHistory";
import type { DatedProfileAttribute } from "./getSyntheticProfileAttributeInputs";

export type TimingEvidence = {source_id:string; locator:string; filing_time:string|null; site_time:string|null};
export type DisclosureFact = {
  snapshot:"chosen"|"current"; fact:string; unit:string; value:string|null;
  evidence:TimingEvidence[];
};
export async function getOrganizationDisclosure(
  id:string, day:string, liveAttributes?: readonly DatedProfileAttribute[],
): Promise<DisclosureFact[]> {
  if (!demo) return readFacts("SELECT * FROM api.organization_disclosure($1,$2::date)", "organization_disclosure");
  return inSnapshot(async () => {
    const compiled = await getCompiledProfileDisclosureHistory(id);
    const transfers = compiled?.transfers ? await readFacts(
      "SELECT * FROM api.profile_disclosure_transfer_facts($1,$2::date,$3::jsonb)",
      "compiled_disclosure_transfers", [id,day,JSON.stringify(compiled.transfers)],
    ) : await readFacts("SELECT * FROM api.synthetic_organization_disclosure_transfers($1,$2::date)", "synthetic_disclosure_transfers");
    let details: DisclosureFact[];
    if (compiled?.details) {
      details = await readFacts("SELECT * FROM api.profile_disclosure_detail_facts($1::date,$2::jsonb,$3::jsonb)",
        "compiled_disclosure_details", [day,JSON.stringify(compiled.details.attributes),JSON.stringify(compiled.details.typed)]);
    } else if (liveAttributes) {
      details = await readFacts(
        `SELECT * FROM api.profile_disclosure_detail_facts($2::date,$3::jsonb,(
            SELECT jsonb_agg(to_jsonb(t)) FROM api.typed_disclosure_clock t WHERE t.entity_id=$1
        ))`,
        "live_profile_disclosure_details", [id,day,JSON.stringify(liveAttributes)],
      );
    } else {
      details = await readFacts("SELECT * FROM api.organization_disclosure_details($1,$2::date)", "organization_disclosure_details");
    }
    return [...transfers,...details]
      /* metric:disclosure_timing */.sort((a,b) => a.fact.localeCompare(b.fact) || a.unit.localeCompare(b.unit));
  });

  function readFacts(query:string, name:string, args=[id,day]) {
    return rows<DisclosureFact>(`WITH facts AS MATERIALIZED (${query}),
    formatted AS (
      SELECT snapshot,fact,unit,CASE WHEN fact NOT IN ('spending','receipts') THEN value END label,
        value,source_id,locator,filing_time,site_time FROM facts
    )
    SELECT snapshot,fact,unit,CASE WHEN fact IN ('spending','receipts') THEN
      CASE WHEN bool_and(value IS NOT NULL) THEN (/* metric:disclosure_timing */ sum(CASE WHEN fact IN ('spending','receipts') THEN value::numeric END))::text END ELSE label END value,
      jsonb_agg(jsonb_build_object('source_id',source_id,'locator',locator,'filing_time',filing_time,'site_time',site_time)
        /* metric:disclosure_timing */ ORDER BY source_id,locator) evidence
    FROM formatted GROUP BY snapshot,fact,unit,label /* metric:disclosure_timing */ ORDER BY fact,unit,snapshot,label`, args, name);
  }
}
