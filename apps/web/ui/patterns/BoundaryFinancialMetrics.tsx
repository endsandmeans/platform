import { display } from "../format";
import { metricLabel } from "../../lib/metrics";
import { copy } from "../copy";
import { calculationCitation } from "../citations";
import { slot } from "../appearance";
import {
  MetricGroup,
  MetricMethodLink,
  ResearchSection,
  SupportingText,
  EmptyState,
} from "../primitives/ResearchContent";
import type { FinancialTotal } from "../../lib/queries/types";
import type { Params } from "../../lib/research";

const metrics = [
  "gross_known",
  "external_known",
  "internal_known",
  "outgoing_known",
  "unknown_amounts",
] as const;
// The headline omits internal transfers. The full section beneath it states every boundary figure.
const headlineMetrics = [
  "gross_known",
  "external_known",
  "outgoing_known",
  "unknown_amounts",
] as const;

export function BoundaryFinancialMetrics({
  totals,
  params,
  boundary,
  headline = false,
}: {
  totals: FinancialTotal[];
  params: Params;
  boundary: "network" | "campaign";
  headline?: boolean;
}) {
  const network = boundary === "network";
  const groups = (keys: readonly (typeof metrics)[number][]) =>
    totals.map((t) => (
      <MetricGroup
        headline={headline}
        key={t.currency}
        unreconciled={t.unreconciled}
        title={t.currency}
        entries={keys.map((key) => [
          metricLabel(key, boundary),
          key === "unknown_amounts"
            ? display.number(t[key])
            : display.currency(t[key], t.currency, copy.noKnownAmount),
          calculationCitation(key, { ...params, currency: t.currency }),
        ])}
      />
    ));
  if (headline)
    return totals.length ? (
      <section data-ui="BoundaryFinancialMetrics" {...slot("headlineFigures")}>
        {groups(headlineMetrics)}
      </section>
    ) : null;
  return (
    <section data-ui="BoundaryFinancialMetrics">
      <ResearchSection
        title={
          network
            ? copy.networkFinancialFlowsHeading
            : copy.financialFlowsHeading
        }
      >
        <SupportingText>
          {network
            ? copy.networkFinancialBoundaryDescription
            : copy.financialBoundaryDescription}
        </SupportingText>
        {totals.length > 1 && (
          <MetricMethodLink metric="financial_group_order" />
        )}
        {groups(metrics)}
        {!totals.length && (
          <EmptyState>
            {network ? copy.noNetworkTransfers : copy.noCampaignTransfers}
          </EmptyState>
        )}
      </ResearchSection>
    </section>
  );
}
