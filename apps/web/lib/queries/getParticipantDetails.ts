import { rows } from "./client";
import { date,param,type Params } from "../research";
export type ParticipantEvidence={source_id:string;line:number};
export type SharedParticipant={
  role:string;participant:string|null;participant_name:string|null;overall_count:string;committee_count:string;
  committee_ids:string[];evidence:(ParticipantEvidence & {committee:string;name:string;day:string})[];
};
export type ContributorAmount={
  contributor:string;overlap_count:string;committee_id:string;currency:string;amount:string;
  share:string|null;evidence:ParticipantEvidence[];
};
export type ParticipantDetails={items:SharedParticipant[];amounts:ContributorAmount[];collected:string[]};
export async function getParticipantDetails(targets:string[], p:Params={}):Promise<ParticipantDetails> {
  const ids=[...new Set(targets)];
  if (!ids.length || ids.length>2) return {items:[], amounts:[], collected:[]};
  const args=[ids,date(param(p,"from")),date(param(p,"to"))];
  const [items,amounts,collected]=await Promise.all([
    rows<SharedParticipant>(`SELECT * FROM api.infrastructure_in_period($2::date,$3::date) WHERE committee_ids && $1::uuid[]
      /* metric:filing_participants */ ORDER BY role,participant_name,evidence`,args),
    rows<ContributorAmount>(`SELECT * FROM api.contributor_comparison($1::uuid[],$2::date,$3::date)
      /* metric:filing_participants */ ORDER BY committee_id,currency,amount DESC,contributor`,args),
    rows<{committee_id:string}>(`SELECT DISTINCT committee_id FROM api.participant_locator
      WHERE role='contributor' AND committee_id=ANY($1::uuid[]) AND ($2::date IS NULL OR filed_day>=$2) AND ($3::date IS NULL OR filed_day<=$3)`,args)
  ]);
  return {items,amounts,collected:collected.map(r=>r.committee_id)};
}
