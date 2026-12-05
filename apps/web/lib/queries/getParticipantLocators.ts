import {rows} from "./client";
export type ParticipantLocator={line_no:number;committee_id:string;committee_name:string;role:string|null;identifier:string|null;organization_id:string|null;organization_name:string|null;amount:string|null;currency:string|null;};
export function getParticipantLocators(source:string):Promise<ParticipantLocator[]> {
  return rows<ParticipantLocator>(`SELECT line_no,committee_id,committee_name,role,organization_id,organization_name,amount,currency,NULL::text identifier FROM api.participant_locator WHERE source_id=$1
    UNION ALL SELECT line_no,entity_id,name,NULL,NULL,NULL,NULL,NULL,namespace||' '||identifier FROM api.identifier_locator WHERE source_id=$1
    /* metric:filing_participants */ ORDER BY line_no`,[source], "source_participant_locators");
}
