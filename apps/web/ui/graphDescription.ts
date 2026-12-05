import { date, type Params } from "../lib/research";
import { anchorMetric, networkDepth, usesDocumentedEvidence } from "../lib/discovery";
import { branchLimits, type OpenBranch } from "../lib/networkBranches";
import { metricName } from "../lib/metrics";
import { display } from "./format";
import { queryValue } from "./navigation";
import { copy } from "./copy";
export function graphDescription(graphParams: Params, anchorLabel?: string, placeLabel?: string, openBranches: OpenBranch[] = []) {
  const from = date(queryValue(graphParams, "from"));
  const to = date(queryValue(graphParams, "to"));
  const scope = copy.networkScopeSummary(
    anchorLabel ? copy.graphAnchor(anchorLabel) : copy.graphScopeLabel,
    networkDepth(graphParams),
    from || to
      ? copy.networkPeriodRange(display.period(from) ?? copy.periodOpen, display.period(to) ?? copy.periodOpen)
      : copy.allRecordedDates,
    placeLabel || queryValue(graphParams, "place") || copy.allRecordedPlaces,
    queryValue(graphParams, "role") || copy.allGeographicRoles,
    queryValue(graphParams, "category") || copy.graphAllRelationshipTypes,
  );
  const evidence = usesDocumentedEvidence(graphParams)
    ? copy.graphRankedEvidenceScope(metricName(anchorMetric(graphParams)))
    : copy.graphAllEvidenceClasses;
  const details = [scope, evidence];
  if (openBranches.length) {
    details.push(copy.graphExpandedScope(openBranches.map(branch => branch.name), branchLimits.distance));
  }
  return details.join(copy.separator);
}
