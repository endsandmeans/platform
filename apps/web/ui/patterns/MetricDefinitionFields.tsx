import { type MetricDefinition } from "../../lib/metrics";
import { copy } from "../copy";
import { BodyText, SupportingText } from "../primitives/ResearchContent";
export function MetricDefinitionFields({
  definition,
  version,
}: {
  definition: MetricDefinition;
  version: string;
}) {
  return (
    <div id="metric-definition" data-ui="MetricDefinitionFields">
      <BodyText>{copy.namedMetricVersion(definition.name, version)}</BodyText>
      <BodyText>{definition.definition}</BodyText>
      {definition.formula !== definition.definition && (
        <SupportingText>
          {copy.metricFormula(definition.formula)}
        </SupportingText>
      )}
      <SupportingText>
        {copy.metricInclusion(definition.inclusion)}
      </SupportingText>
      <SupportingText>
        {copy.metricLimitations(definition.limitations)}
      </SupportingText>
      <SupportingText>
        {copy.metricMethodologyVersion(definition.methodologyVersion)}
      </SupportingText>
    </div>
  );
}
