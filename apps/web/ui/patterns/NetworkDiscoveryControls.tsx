import {
  anchorMetric,
  anchorMetrics,
  networkDepth,
  type AnchorMetric,
} from "../../lib/discovery";
import { copy } from "../copy";
import { date, param, type Params } from "../../lib/research";
import { researchLink, routes } from "../navigation";
import { Nav } from "../primitives/bootstrap";
import { ResearchLink, SupportingText } from "../primitives/ResearchContent";
import { NetworkDepthNavigation } from "./NetworkDepthNavigation";
import { slot } from "../appearance";
export function NetworkDiscoveryControls({
  params,
  action = routes.atlas,
}: {
  params: Params;
  action?: string;
}) {
  const metric = anchorMetric(params),
    depth = networkDepth(params);
  const from = date(param(params, "from")),
    to = date(param(params, "to"));
  return (
    <section data-ui="NetworkDiscoveryControls" {...slot("researchSection")}>
      <Nav
        as="nav"
        aria-label={copy.networkRankingLabel}
        {...slot("networkDepthChoices")}
      >
        {(Object.keys(anchorMetrics) as AnchorMetric[]).map((key) => (
          <ResearchLink
            key={key}
            control="select-network-ranking"
            current={key === metric}
            href={researchLink(routes.atlas, params, { order: key, after: "" })}
          >
            {copy.networkRankLabels[key]}
          </ResearchLink>
        ))}
      </Nav>
      <NetworkDepthNavigation params={params} depth={depth} action={action} />
      <SupportingText>
        {copy.networkScopeSummary(
          copy.networkRankLabels[metric],
          depth,
          from || to
            ? copy.networkPeriodRange(
                from || copy.periodOpen,
                to || copy.periodOpen,
              )
            : copy.allRecordedDates,
          param(params, "place") || copy.allRecordedPlaces,
          param(params, "role") || copy.allGeographicRoles,
          param(params, "category") || copy.allDocumentedRelationships,
        )}
      </SupportingText>
    </section>
  );
}
