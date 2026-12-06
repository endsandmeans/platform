"use client";
import { FocusComparison } from "./FocusComparison";
import type {MechanismLabel} from "../../lib/queries/getMechanismLabels";
import { OfficialName, useFiledName } from "../primitives/OfficialName";
import { FilingParticipants } from "./FilingParticipants";
import type { ParticipantDetails } from "../../lib/queries/getParticipantDetails";
import { OrganizationAttributes, CommitteeTimeline, CommitteeReceiptTrace } from "./OrganizationAttributes";
import type { AttributeValue } from "../../lib/queries/getOrganizationComparison";
import type { ReceiptStep } from "../../lib/queries/getCommitteeReceiptTrace";
import { LastDocumented } from "./LastDocumented";
import { display } from "../format";
import { useEffect, useRef, useState } from "react";
import { copy } from "../copy";
import {
  routes,
  queryFields,
  networkInspectionLink,
  type Params,
} from "../navigation";
import type { getVisibleTransferTotals } from "../../lib/queries/getVisibleTransferTotals";
import { displayedRecordsCitation, sourceCitation } from "../citations";
import { type Edge, type Entity, profile } from "../../lib/research";
import type { Claim } from "../../lib/queries/types";
import { slot } from "../appearance";
import { Form, FormSelect, FormControl, FormLabel, Button } from "../primitives/bootstrap";
import {
  BodyText,
  MetricGroup,
  RecordFields,
  ResearchLink,
  ResearchSection,
} from "../primitives/ResearchContent";
import { CitedValue } from "../primitives/Citations";
import { PreservedFields } from "./ResearchForms";
import { EntityPurposes, StatedPurpose } from "./StatedObjectives";
import type { StatedObjective } from "../../lib/queries/getStatedObjectives";

export function NetworkInspector({
  params,
  edges,
  selected,
  entity,
  claim,
  diagram,
  labels=[], participants, compared = [], attributes = [], receiptTrace = [],
  drawnNames = [],
  totals = [],
  objectives = [],
}: {
  params: Params;
  edges: Edge[];
  selected: string;
  entity?: Entity;
  claim?: Claim;
  diagram?: Edge["diagram"];
  labels?:MechanismLabel[]; participants?:ParticipantDetails;
  compared?: string[]; attributes?: AttributeValue[]; receiptTrace?: ReceiptStep[];
  drawnNames?: string[];
  totals?: Awaited<ReturnType<typeof getVisibleTransferTotals>>;
  objectives?: StatedObjective[];
}) {
  const filedName=useFiledName();
  const [search, setSearch] = useState("");
  const region = useRef<HTMLElement>(null);
  const selector = useRef<HTMLSelectElement>(null);
  useEffect(() => {
    function focusFragment() {
      if (location.hash === "#network-inspector-select" && !selected)
        selector.current?.focus();
      if (location.hash === "#network-inspector" && selected)
        region.current?.focus();
    }
    focusFragment();
    window.addEventListener("hashchange", focusFragment);
    return () => window.removeEventListener("hashchange", focusFragment);
  }, [selected]);
  const names = new Map<string, string>();
  for (const edge of edges) {
    names.set(edge.subject, edge.src);
    names.set(edge.object, edge.dst);
  }
  const needle = search.trim().toLowerCase();
  const matchingNames = [...names].filter(([id, name]) =>
    !needle || (drawnNames.includes(id) && name.toLowerCase().includes(needle))
  );
  const initialRecord = needle && matchingNames.length ? "entity." + matchingNames[0][0] : selected;
  if (!edges.length && !selected) return null;
  return (
    <section
      ref={region}
      data-ui="NetworkInspector"
      id="network-inspector"
      aria-label={copy.networkInspectorHeading}
      tabIndex={-1}
      {...slot("researchSection")}
    >
      <ResearchSection title={copy.networkInspectorHeading}>
        <Form
          method="get"
          action={routes.network + "#network-inspector"}
          {...slot("networkInspectForm")}
        >
          <PreservedFields params={params} names={queryFields} />
          <FormLabel htmlFor="explorer-jump">{copy.explorerJump}</FormLabel>
          <FormControl id="explorer-jump" type="search" data-control="search-visible-nodes" value={search}
            onChange={event => setSearch(event.currentTarget.value)} aria-controls="network-inspector-select" />
          <FormLabel htmlFor="network-inspector-select">
            {copy.inspectNetworkRecordLabel}
          </FormLabel>
          <FormSelect
            ref={selector}
            id="network-inspector-select"
            key={selected + search}
            name="inspect"
            data-control="select-network-record"
            defaultValue={initialRecord}
          >
            <option value="">{copy.chooseNetworkRecord}</option>
            <optgroup label={copy.inspectNetworkEntities}>
              {matchingNames.map(([id, name]) => (
                <option key={id} value={"entity." + id}>
                  {filedName(id,name)}
                </option>
              ))}
            </optgroup>
            <optgroup label={copy.inspectNetworkRelationships}>
              {!needle && edges.map((edge) => (
                <option key={edge.id} value={"claim." + edge.id}>
                  {copy.networkEdgeLabel(
                    filedName(edge.subject,edge.src),
                    edge.predicate.replaceAll("_", " "),
                    filedName(edge.object,edge.dst),
                  ) + copy.separator + copy.documentationLabel(edge.documentation, true)}
                </option>
              ))}
            </optgroup>
          </FormSelect>
          <Button type="submit" data-control="inspect-selected-network-record">
            {copy.inspectNetworkAction}
          </Button>
        </Form>
        <OrganizationAttributes labels={labels} ids={compared} rows={attributes} />
        {entity && <CommitteeTimeline id={entity.id} rows={attributes} />}
        {participants && <FilingParticipants ids={compared} names={Object.fromEntries(names)} details={participants}/>}
        <CommitteeReceiptTrace steps={receiptTrace} />
        {entity && (
          <>
            <BodyText>
              <CitedValue
                value={<OfficialName entity={entity.id} name={entity.name}/>}
                citation={sourceCitation(entity)}
              />
            </BodyText>
            <BodyText>
              <StatedPurpose records={objectives} entity={entity.id} />
            </BodyText>
            {totals.map(row => (
              <MetricGroup key={row.currency} title={copy.explorerTotalsHeading + copy.separator + row.currency} entries={[
                [copy.entityTransferDirections.incoming, display.currency(row.received, row.currency, copy.noKnownAmount), displayedRecordsCitation("visible_transfer_totals", "explorer-records", true)],
                [copy.entityTransferDirections.outgoing, display.currency(row.sent, row.currency, copy.noKnownAmount), displayedRecordsCitation("visible_transfer_totals", "explorer-records", true)],
                [copy.entityTransferDirections.incoming + copy.separator + copy.explorerUnknownAmounts, display.number(row.unknown_received), displayedRecordsCitation("visible_transfer_totals", "explorer-records", true)],
                [copy.entityTransferDirections.outgoing + copy.separator + copy.explorerUnknownAmounts, display.number(row.unknown_sent), displayedRecordsCitation("visible_transfer_totals", "explorer-records", true)],
              ]} />
            ))}
            <ResearchLink
              href={profile(entity)}
              control="open-inspected-network-entity"
            >
              {copy.openNetworkProfile}
            </ResearchLink>
          </>
        )}
        {claim && (
          <>
            <FocusComparison result={edges.find(edge => edge.id === claim.id)?.focusComparison} params={params} />
            <EntityPurposes entities={claim.participants} records={objectives} />
            <BodyText><LastDocumented date={claim.documentation} citedSourceId={claim.source_id} assertionId={claim.id} /></BodyText>
            <RecordFields
              citation={sourceCitation(claim)}
              entries={[
                [copy.networkClaimStatement, display.statement(claim.statement_parts, claim.statement)],
                ...(claim.currency ? [[copy.transferOriginalAmountLabel, display.currency(claim.amount, claim.currency, copy.amountUndisclosed)] as const] : []),
                ...(diagram?.category ? [[copy.transferCategoryLabel, diagram.category_label ?? diagram.category] as const] : []),
                ...(diagram?.quoted_purpose ? [[copy.filedPurpose, diagram.quoted_purpose] as const] : []),
                ...(diagram?.indicator ? [[copy.filedIndicator, diagram.indicator] as const] : []),
                [copy.evidenceClassLabel, claim.classification],
                [copy.attributedToLabel, claim.attribution],
                [
                  copy.evidenceChallengeLabel,
                  claim.challenged
                    ? copy.publishedChallenge
                    : copy.noPublishedChallenge,
                ],
                [copy.limitationsLabel, claim.limitations],
              ]}
            />
            <ResearchLink
              href={routes.evidence(claim.id)}
              control="open-inspected-network-claim"
            >
              {copy.openNetworkEvidence}
            </ResearchLink>
          </>
        )}
        {selected && !entity && !claim && (
          <BodyText>{copy.networkSelectionOutsideView}</BodyText>
        )}
        {selected && (
          <BodyText>
            <ResearchLink
              href={networkInspectionLink(params)}
              control="clear-network-inspection"
            >
              {copy.clearNetworkInspection}
            </ResearchLink>
          </BodyText>
        )}
      </ResearchSection>
    </section>
  );
}
