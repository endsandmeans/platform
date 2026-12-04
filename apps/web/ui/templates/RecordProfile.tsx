import { copy } from "../copy";
import { sourceCitation, calculationCitation } from "../citations";
import { CitedValue } from "../primitives/Citations";
import { ResearchPage } from "../templates/ResearchPage";
import { routes, researchLink } from "../navigation";
import {
  ResearchSection,
  ResearchLink,
  MetricGroup,
  SupportingText,
  EmptyState,
  RecordFields,
  RecordList,
} from "../primitives/ResearchContent";
import { RelationshipGraph } from "../patterns/RelationshipGraph";
import { RelationshipTable } from "../patterns/RelationshipTable";
import { human, type Entity, type Edge } from "../../lib/research";
import type {
  EntityIdentifier,
  EntityTransferTotal,
  FinancialTotal,
  SourceRecord,
} from "../../lib/queries/types";
export function RecordProfile({
  e,
  edges,
  identifiers,
  sources,
  totals,
  transferTotals = [],
}: {
  e: Entity;
  edges: Edge[];
  identifiers: EntityIdentifier[];
  sources: SourceRecord[];
  totals: FinancialTotal[];
  transferTotals?: EntityTransferTotal[];
}) {
  const campaign = e.kind === "campaign",
    id = e.id;
  return (
    <section data-ui="RecordProfile">
      <ResearchPage
        section={human(e.kind) + copy.profileSectionSuffix}
        title={<CitedValue value={e.name} citation={sourceCitation(e)} />}
      >
        {identifiers.length > 0 && (
          <ResearchSection title={copy.officialIdentifiersHeading}>
            <RecordFields
              entries={identifiers.map((item) => [
                item.namespace,
                item.identifier,
                sourceCitation(item),
              ])}
            />
          </ResearchSection>
        )}
        {e.kind === "organization" && (
          <ResearchSection title={copy.entityTransfersHeading}>
            {transferTotals.length ? (
              <>
                <SupportingText>{copy.entityTransferScope}</SupportingText>
                {transferTotals.map((group) => (
                  <MetricGroup
                    key={group.direction + group.currency}
                    title={
                      copy.entityTransferDirections[group.direction] +
                      copy.separator +
                      group.currency
                    }
                    entries={(
                      [
                        "entity_total",
                        "entity_count",
                        "entity_unknown",
                      ] as const
                    ).map((metric) => [
                      copy.entityTransferMetricLabels[metric],
                      group[metric] ?? copy.noKnownAmount,
                      calculationCitation(metric, {
                        entity: id,
                        direction: group.direction,
                        currency: group.currency,
                      }),
                    ])}
                  />
                ))}
              </>
            ) : (
              <EmptyState>{copy.noEntityTransfers}</EmptyState>
            )}
          </ResearchSection>
        )}
        {campaign && (
          <ResearchSection title={copy.financialFlowsHeading}>
            <SupportingText>{copy.financialBoundaryDescription}</SupportingText>
            {totals.map((t) => (
              <MetricGroup
                key={t.currency}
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
                  copy.financialMetricLabels[key],
                  t[key] ?? copy.noKnownAmount,
                  calculationCitation(
                    key,
                    { campaign: id, currency: t.currency },
                    true,
                  ),
                ])}
              />
            ))}
            {!totals.length && (
              <EmptyState>{copy.noCampaignTransfers}</EmptyState>
            )}
          </ResearchSection>
        )}
        <ResearchSection
          title={copy.connectedRecordsHeading}
          action={
            edges.length > 0 && (
              <ResearchLink
                control="explore-profile-network"
                href={researchLink(routes.network, {}, { focus: id })}
              >
                {copy.exploreConnectionsAction}
              </ResearchLink>
            )
          }
        >
          <RelationshipGraph edges={edges.slice(0, 12)} />
          <RelationshipTable edges={edges} />
        </ResearchSection>
        <ResearchSection title={copy.profileSourcesHeading}>
          {sources.length ? (
            <RecordList
              control="open-profile-source"
              entries={sources.map((s) => ({
                id: s.id,
                citation: sourceCitation(s),
                title: s.publisher + copy.separator + s.source_key,
                href: routes.source(s.id),
              }))}
            />
          ) : (
            <SupportingText>{copy.relationshipSourcesHint}</SupportingText>
          )}
        </ResearchSection>
      </ResearchPage>
    </section>
  );
}
