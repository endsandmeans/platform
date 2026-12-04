import { metricIdsFor, type MetricId } from "./metrics";
import { param, type Params } from "./research";
import { branchLimits } from "./networkBranches";

export const anchorMetrics = metricIdsFor("getRankedNetworkAnchors", "ranking");
export type AnchorMetric = MetricId;
export function isAnchorMetric(value: string): value is AnchorMetric {
  return anchorMetrics.some((key) => key === value);
}
export function anchorMetric(params: Params): AnchorMetric {
  const key = param(params, "order");
  return isAnchorMetric(key) ? key : "documented_links";
}
export function usesDocumentedEvidence(params: Params) {
  return param(params, "basis") === "documented";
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
