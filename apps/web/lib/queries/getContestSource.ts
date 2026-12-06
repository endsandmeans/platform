import { demo } from "../dataset";
import { rows } from "./client";
import type { ContestFiling } from "../contests";

export async function getContestSource(id:string): Promise<ContestFiling[]> {
  if (!demo) return [];
  return rows("SELECT * FROM api.contest_filing WHERE source_id=$1",[id]);
}
