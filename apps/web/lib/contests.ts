import type { ReceiptStep } from "./queries/getCommitteeReceiptTrace";
import type { MechanismLabel } from "./queries/getMechanismLabels";

export type ContestFiling = {
  source_id:string; contest_id:string; record_type:string; office:string|null; state:string|null; district:string|null;
  cycle:string|null; candidate_id:string|null; candidate_name:string|null; party:string|null; spender:string|null;
  indicator:"support"|"oppose"|null; amount:string|null; currency:string|null; line_id:string|null; event:string|null; event_day:string|null;
};
export type Spending = {
  spender:string|null; candidate_id:string|null; indicator:"support"|"oppose"|null; dimension:"contest"|"spender"|"candidate";
  currency:string; known_amount:string|null; complete:boolean; spender_name:string|null; name_source_id:string|null;
  name_attribute_id:string|null; control_matches:boolean|null;
};
export type ContestLine = Pick<ContestFiling,"source_id"|"line_id"|"candidate_id"|"spender"|"indicator"|"currency"|"amount"> & {spender_name:string};
export type ContestChoice = Pick<ContestFiling,"contest_id"|"source_id"|"state"|"district"|"cycle"|"office">;

export type ContestData = {
  roster: ContestFiling[]; filings: ContestFiling[]; totals: Spending[]; lines: ContestLine[];
  contextUnavailable?:boolean; next: string | null; steps: ReceiptStep[]; labels: MechanismLabel[];
};
