import { param, type Params } from "./research";
import { branchLimits } from "./networkBranches";

// These two versioned definitions share their contributing rows with the audit ledger.
export const anchorMetrics = {
  documented_links: {
    version: "1",
    basis: "api.anchor_metric_records",
    population: "documented, unchallenged relationships",
  },
  documented_transfers: {
    version: "1",
    basis: "api.anchor_metric_records",
    population: "current, documented transfers",
  },
} as const;
export type AnchorMetric = keyof typeof anchorMetrics;
export function anchorMetric(params: Params): AnchorMetric {
  const key = param(params, "order");
  return Object.hasOwn(anchorMetrics, key)
    ? (key as AnchorMetric)
    : "documented_links";
}
export function networkDepth(params: Params) {
  return Math.max(
    1,
    Math.min(
      branchLimits.distance,
      Number.parseInt(param(params, "depth")) || 1,
    ),
  );
}
