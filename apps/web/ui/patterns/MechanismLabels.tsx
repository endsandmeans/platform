import type { MechanismLabel } from "../../lib/queries/getMechanismLabels";
import { patternThreshold } from "../../lib/mechanismMethods";
import { metricHref, metricName } from "../../lib/metrics";
import { slot } from "../appearance";
import { sourceCitation } from "../citations";
import { copy } from "../copy";
import { display } from "../format";
import { SourceMarker } from "../primitives/Citations";
import { ResearchLink } from "../primitives/ResearchLink";
import { graphLayout } from "./graphSettings";

function observedValue(row: MechanismLabel) {
  const value = display.number(row.observed);
  if (row.method === "single_source_committee" || row.method === "pass_through_spending") return value + "% " + row.unit;
  if (row.method === "multi_step_chain") return copy.documentedSteps(value);
  return copy.ageDays(value);
}

export function MechanismLabels({ labels }: { labels: MechanismLabel[] }) {
  return (
    <div data-ui="MechanismLabels">
      {labels.length ? labels.map(row => (
        <div key={row.method + row.unit}>
          <ResearchLink control="open-mechanism-explainer" href={metricHref(row.method)}>
            <span {...slot("mechanismLabel")}>{metricName(row.method)}</span>
          </ResearchLink>
          {copy.separator}{observedValue(row)}
          {copy.separator}{copy.qualifyingOrganizations(display.number(row.scope_count))}
          {patternThreshold(row.method) && <span>{copy.separator}{patternThreshold(row.method)}</span>}
          {row.evidence.map((source, index) => <SourceMarker key={index} citation={sourceCitation(source)} />)}
        </div>
      )) : copy.noDocumentedMechanism}
    </div>
  );
}

export function MechanismGraphLabels({ labels }: { labels: Pick<MechanismLabel,"method"|"scope_count">[] }) {
  return (
    <g data-ui="MechanismGraphLabels" {...slot("graphMechanismLabels")}>
      {labels.map(({method,scope_count}, index) => (
        <ResearchLink key={method} control="open-graph-mechanism-explainer"
          href={metricHref(method)} accessibleName={patternThreshold(method) ? metricName(method) + copy.separator + copy.qualifyingOrganizations(display.number(scope_count)) : metricName(method)}>
          <text x={0} y={graphLayout.nodeHeight / 2 + (index + 1) * graphLayout.mechanismLineHeight} textAnchor="middle">
            {copy.shortMechanism[method]}{patternThreshold(method) && copy.separator + display.number(scope_count)}
          </text>
        </ResearchLink>
      ))}
    </g>
  );
}
