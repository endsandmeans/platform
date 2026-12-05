import { metricVersion } from "./metrics";

export const mechanismMethods = [
  "recent_formation",
  "post_election_disclosure",
  "single_source_committee",
  "multi_step_chain",
] as const;
export type MechanismId = (typeof mechanismMethods)[number];
export const mechanismVersionTag = () =>
  mechanismMethods.map(id => id + "." + metricVersion(id)).join(",");
