import { demo } from "../../lib/dataset";
import type { Subscription } from "../../lib/queries/getWatchSubscriptions";
import { WatchSubscriptions } from "../patterns/WatchSubscriptions";
import type {MechanismLabel} from "../../lib/queries/getMechanismLabels";
import { FilingParticipants } from "../patterns/FilingParticipants";
import type { ParticipantDetails } from "../../lib/queries/getParticipantDetails";
import { OfficialName } from "../primitives/OfficialName";
import { DisclosureHistory } from "../patterns/DisclosureHistory";
import type { DisclosureFact } from "../../lib/queries/getOrganizationDisclosure";
import type { DisclosureLink } from "../../lib/queries/getDisclosureLinks";
import { slot } from "../appearance";
import { LastDocumented } from "../patterns/LastDocumented";
import { display } from "../format";
import { metricName } from "../../lib/metrics";
import { OrganizationAttributes, CommitteeTimeline, CommitteeReceiptTrace } from "../patterns/OrganizationAttributes";
import type { AttributeValue } from "../../lib/queries/getOrganizationComparison";
import type { ReceiptStep } from "../../lib/queries/getCommitteeReceiptTrace";
import { AttributeSuppressionNotice } from "../patterns/SuppressionNotice";
import { EntityAttributes } from "../patterns/EntityAttributes";
import type { EntityAttribute } from "../../lib/queries/getEntityAttributes";
import {
  OfficialEventTimeline,
  BeneficiaryStatements,
} from "../patterns/OutcomeEvidence";
import type { RecordedOutcome } from "../../lib/queries/getRecordedOutcomes";
import type { BeneficiaryStatement } from "../../lib/queries/getBeneficiaryStatements";
import { StatedObjectives, StatedPurpose } from "../patterns/StatedObjectives";
import type { StatedObjective } from "../../lib/queries/getStatedObjectives";
import type { CampaignDeclaration } from "../../lib/queries/getCampaignDeclarations";
import { BoundaryFinancialMetrics } from "../patterns/BoundaryFinancialMetrics";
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
  MetricMethodLink,
  RecordFields,
  RecordList,
} from "../primitives/ResearchContent";
import { RelationshipGraph } from "../patterns/RelationshipGraph";
import { RelationshipTable } from "../patterns/RelationshipTable";
import { human, profile, type Params, type Entity, type Edge } from "../../lib/research";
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
  attributes,
  objectives,
  events,
  beneficiaries,
  subscriptions=[], labels=[], participants, disclosure, comparison = [], receiptTrace = [],
  graphParams = {},
  transferTotals = [],
  declarations = [],
}: {
  e: Entity;
  edges: Edge[];
  identifiers: EntityIdentifier[];
  sources: SourceRecord[];
  totals: FinancialTotal[];
  attributes: EntityAttribute[];
  objectives: StatedObjective[];
  events: RecordedOutcome[];
  beneficiaries: BeneficiaryStatement[];
  subscriptions?:Subscription[]; labels?:MechanismLabel[]; participants?:ParticipantDetails;
  disclosure?: {day:string;version:string;facts:DisclosureFact[];links:DisclosureLink[]};
  comparison?: AttributeValue[]; receiptTrace?: ReceiptStep[];
  graphParams?: Params;
  transferTotals?: EntityTransferTotal[];
  declarations?: CampaignDeclaration[];
}) {
  const campaign = e.kind === "campaign",
    id = e.id;
  const entityFigures = (metrics: readonly ("entity_total" | "entity_count" | "entity_unknown")[], headline = false) =>
    transferTotals.map((group) => (
      <MetricGroup
        headline={headline}
        key={group.direction + group.currency}
        unreconciled={group.unreconciled}
        title={
          copy.entityTransferDirections[group.direction] +
          copy.separator +
          group.currency
        }
        entries={metrics.map((metric) => [
          metricName(metric),
          metric === "entity_total"
            ? display.currency(group[metric], group.currency, copy.noKnownAmount)
            : display.number(group[metric]),
          calculationCitation(metric, {
            entity: id,
            direction: group.direction,
            currency: group.currency,
          }),
        ])}
      />
    ));
  return (
    <section data-ui="RecordProfile">
      <ResearchPage
        section={<CitedValue value={human(e.kind) + copy.profileSectionSuffix} citation={sourceCitation(e.type_evidence)} />}
        title={<CitedValue value={<OfficialName entity={e.id} name={e.name}/>} citation={sourceCitation(e)} />}
        lead={<StatedPurpose records={objectives} entity={e.id} />}
        summary={campaign ? (
          <BoundaryFinancialMetrics headline totals={totals} boundary="campaign" params={{ campaign: id }} />
        ) : transferTotals.length ? (
          <div {...slot("headlineFigures")}>{entityFigures(["entity_total"], true)}</div>
        ) : undefined}
      >
        {demo && e.kind === "organization" && <ResearchLink control="open-funding-tree" href={routes.fundingTree(id)}>{copy.fundingTree.open}</ResearchLink>}
        <AttributeSuppressionNotice kind="entity" id={e.id} />
        {subscriptions.length > 0 && <WatchSubscriptions items={subscriptions} />}
        {disclosure && e.kind==="organization" && <DisclosureHistory id={id} day={disclosure.day} version={disclosure.version} facts={disclosure.facts} links={disclosure.links} />}
        <OrganizationAttributes labels={labels} ids={[id]} rows={comparison} />
        {participants && <FilingParticipants ids={[id]} names={{[id]:e.name}} details={participants}/>}
        <CommitteeTimeline rows={comparison} id={id} />
        <CommitteeReceiptTrace steps={receiptTrace} />
        <EntityAttributes attributes={attributes} />
        <StatedObjectives records={objectives.filter(o => o.entity_id === id)} />
        <OfficialEventTimeline events={events} />
        <BeneficiaryStatements statements={beneficiaries} />
        {declarations.length > 0 && (
          <ResearchSection title={copy.campaignDeclarationHeading}>
            <RecordList
              order="declaration_order"
              entries={declarations.map((d) => ({
                id: d.source_id!,
                title: d.declaration,
                label: <>{d.locator}{copy.separator}<LastDocumented date={d.documentation} citedSourceId={d.source_id} /></>,
                citation: sourceCitation(d),
              }))}
            />
          </ResearchSection>
        )}
        {identifiers.length > 0 && (
          <ResearchSection title={copy.officialIdentifiersHeading}>
            <MetricMethodLink metric="identifier_order" />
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
                {transferTotals.length > 1 && <MetricMethodLink metric="financial_group_order" />}
                {entityFigures(["entity_total", "entity_count", "entity_unknown"])}
              </>
            ) : (
              <EmptyState>{copy.noEntityTransfers}</EmptyState>
            )}
          </ResearchSection>
        )}
        {campaign && (
          <BoundaryFinancialMetrics
            totals={totals}
            boundary="campaign"
            params={{ campaign: id }}
          />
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
          <RelationshipGraph labels={labels} graphParams={graphParams} destination={profile(e)} objectives={objectives} anchorLabel={e.name} anchorId={e.id} edges={edges.slice(0, 12)} />
          <RelationshipTable objectives={objectives} edges={edges} />
        </ResearchSection>
        <ResearchSection title={copy.profileSourcesHeading}>
          {sources.length ? (
            <RecordList
              order="document_order"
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
