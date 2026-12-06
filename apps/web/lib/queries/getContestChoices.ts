import { demo } from "../dataset";
import { rows } from "./client";
import type { ContestChoice } from "../contests";

export async function getContestChoices(): Promise<ContestChoice[]> {
  if (!demo) return [];
  return rows("SELECT DISTINCT ON (state,district,cycle,office,contest_id) state,district,cycle,office,contest_id,source_id FROM api.contest_filing WHERE record_type='contest_candidate' /* metric:contest_spending */ ORDER BY state,district,cycle,office,contest_id,source_id");
}
