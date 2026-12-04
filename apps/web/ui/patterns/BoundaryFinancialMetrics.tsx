import { display } from "../format";
import { metricLabel } from "../../lib/metrics";
import { copy } from "../copy";
import { calculationCitation } from "../citations";
import {
  MetricGroup,
  MetricMethodLink,
  ResearchSection,
  SupportingText,
  EmptyState,
} from "../primitives/ResearchContent";
import type { FinancialTotal } from "../../lib/queries/types";
import type { Params } from "../../lib/research";

export function BoundaryFinancialMetrics({
  totals,
  params,
  boundary,
}: {
  totals: FinancialTotal[];
  params: Params;
  boundary: "network" | "campaign";
}) {
  const network = boundary === "network";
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
        {totals.map((t) => (
          <MetricGroup
            key={t.currency}
            unreconciled={t.unreconciled}
            title={t.currency}
            entries={(
              [
                "gross_known",
                "external_known",
                "internal_known",
                "outgoing_known",
                "unknown_amounts",
              ] as const
            ).map((key) => [
              metricLabel(key, boundary),
              key === "unknown_amounts"
                ? display.number(t[key])
                : display.currency(t[key], t.currency, copy.noKnownAmount),
              calculationCitation(key, { ...params, currency: t.currency }),
            ])}
          />
        ))}
        {!totals.length && (
          <EmptyState>
            {network ? copy.noNetworkTransfers : copy.noCampaignTransfers}
          </EmptyState>
        )}
      </ResearchSection>
    </section>
  );
}
