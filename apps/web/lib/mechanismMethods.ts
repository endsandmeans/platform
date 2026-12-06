import { metricDefinition, metricVersion } from "./metrics";

export const mechanismMethods = [
  "recent_formation",
  "post_election_disclosure",
  "single_source_committee",
  "multi_step_chain",
  "pass_through_spending",
] as const;
export type MechanismId = (typeof mechanismMethods)[number];
export const mechanismVersionTag = () =>
  mechanismMethods.map(id => id + "." + metricVersion(id)).join(",");

export function patternThreshold(method: MechanismId): string {
  return method === "pass_through_spending" || method === "single_source_committee" || method === "multi_step_chain"
    ? metricDefinition(method)!.definition : "";
}
