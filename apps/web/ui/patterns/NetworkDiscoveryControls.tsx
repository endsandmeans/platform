import { display } from "../format";
import { metricName } from "../../lib/metrics";
import type { FilterOption } from "../../lib/queries/getFilterOptions";
import { anchorMetric, anchorMetrics, networkDepth } from "../../lib/discovery";
import { copy } from "../copy";
import { date, param, type Params } from "../../lib/research";
import { researchLink, routes } from "../navigation";
import { Nav } from "../primitives/bootstrap";
import { ResearchLink, SupportingText } from "../primitives/ResearchContent";
import { NetworkDepthNavigation } from "./NetworkDepthNavigation";
import { slot } from "../appearance";
export function NetworkDiscoveryControls({
  params,
  options,
  action = routes.atlas,
}: {
  params: Params;
  options: FilterOption[];
  action?: string;
}) {
  const metric = anchorMetric(params),
    depth = networkDepth(params);
  const place = param(params, "place");
  const placeLabel =
    options.find((o) => o.key === "place" && o.value === place)?.label ?? place;
  const from = date(param(params, "from")),
    to = date(param(params, "to"));
  return (
    <section data-ui="NetworkDiscoveryControls" {...slot("researchSection")}>
      <Nav
        as="nav"
        aria-label={copy.networkRankingLabel}
        {...slot("networkDepthChoices")}
      >
        {anchorMetrics.map((key) => (
          <ResearchLink
            key={key}
            control="select-network-ranking"
            current={key === metric}
            href={researchLink(routes.atlas, params, { order: key, after: "" })}
          >
            {metricName(key)}
          </ResearchLink>
        ))}
      </Nav>
      <NetworkDepthNavigation params={params} depth={depth} action={action} />
      <SupportingText>
        {copy.networkScopeSummary(
          metricName(metric),
          depth,
          from || to
            ? copy.networkPeriodRange(
                display.period(from) ?? copy.periodOpen,
                display.period(to) ?? copy.periodOpen,
              )
            : copy.allRecordedDates,
          placeLabel || copy.allRecordedPlaces,
          param(params, "role") || copy.allGeographicRoles,
          param(params, "category") || copy.allDocumentedRelationships,
        )}
      </SupportingText>
    </section>
  );
}
