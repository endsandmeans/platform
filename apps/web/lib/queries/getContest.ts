import { getCompiledContest } from "./getCompiledContest";
import { demo } from "../dataset";
import { optionalCalculation, rows } from "./client";
import { getContestReceiptTrace } from "./getContestReceiptTrace";
import { getMechanismLabels } from "./getMechanismLabels";
import { getPublishedDataVersion } from "./getPublishedDataVersion";

import type { ContestData, ContestFiling, ContestLine, Spending } from "../contests";

export async function getContest(id:string, after:string|null):Promise<ContestData|undefined> {
  if (!demo) return;
  if (!after) {
    const compiled = await getCompiledContest(id);
    if (compiled) return compiled;
  }
  const [filings,totals,lines] = await Promise.all([
    rows<ContestFiling>("SELECT * FROM api.contest_filing WHERE contest_id=$1 AND record_type<>'schedule_e' /* metric:contest_spending */ ORDER BY candidate_id,source_id",[id]),
    rows<Spending>("SELECT * FROM api.contest_total_detail WHERE contest_id=$1 /* metric:contest_spending */ ORDER BY dimension,complete DESC,known_amount DESC NULLS LAST,spender,candidate_id,indicator",[id]),
    rows<ContestLine>("SELECT * FROM api.contest_expenditure WHERE contest_id=$1 AND ($2::uuid IS NULL OR source_id>$2) /* metric:contest_spending */ ORDER BY source_id LIMIT 21",[id,after]),
  ]);
  const roster=filings.filter(row=>row.record_type==="contest_candidate");
  if (!roster.length) return;
  const spenders=[...new Set(totals.flatMap(row=>row.spender ? [row.spender] : []))];
  const context=await optionalCalculation(async ()=>{
    const steps=await getContestReceiptTrace(spenders);
    const [eligibility] = spenders.length ? await rows<{possible:boolean}>(
      "SELECT api.contest_mechanisms_possible($1::uuid[]) AS possible", [spenders],
    ) : [];
    const labels=eligibility?.possible ? await getMechanismLabels(spenders,{},await getPublishedDataVersion()) : [];
    return {steps,labels};
  });
  return {roster,totals,filings,lines:lines.slice(0,20),next:lines.length>20 ? lines[19].source_id : null,steps:context?.steps ?? [],labels:context?.labels ?? [],contextUnavailable:!context};
}
