"use client";
import { useFiledName } from "../primitives/OfficialName";
import type { ReactNode } from "react";
import { date, param, type Entity, type Params } from "../../lib/research";
import { networkDepth } from "../../lib/discovery";
import { copy } from "../copy";
import { graphDescription } from "../graphDescription";
import type { OpenBranch } from "../../lib/networkBranches";
import { display } from "../format";
import { slot } from "../appearance";
import { researchLink, routes } from "../navigation";
import { Nav, FormCheckInput } from "../primitives/bootstrap";
import { ResearchLink } from "../primitives/ResearchLink";
import { PublishedDataVersion } from "../primitives/PublishedDataVersion";

export function NetworkEntryQuestions({params}: {params: Params}) {
  const link = (mode: string) => researchLink(routes.network, params, {traceMode: mode, category: "funds"});
  return (
    <Nav as="nav" data-ui="NetworkEntryQuestions" {...slot("explorerQuestions")} aria-label={copy.explorerQuestionHeading}>
      <ResearchLink control="trace-money-sent" current={params.traceMode === "outgoing-transfers"} href={link("outgoing-transfers")}>{copy.explorerSentQuestion}</ResearchLink>
      <ResearchLink control="trace-money-received" current={params.traceMode === "incoming-transfers"} href={link("incoming-transfers")}>{copy.explorerReceivedQuestion}</ResearchLink>
    </Nav>
  );
}

export function NetworkExplorer({entity, params, graph, detail, placeLabel, openBranches, list, trail}: {
  entity: Entity; params: Params; graph: ReactNode; detail: ReactNode; placeLabel?: string; openBranches: OpenBranch[]; list: ReactNode; trail: ReactNode;
}) {
  const name=useFiledName()(entity.id,entity.name);
  const guide = graphDescription(params, name, placeLabel, openBranches);
  const from = date(param(params,"from")), to = date(param(params,"to"));
  const period = from || to ? copy.networkPeriodRange(display.period(from) ?? copy.periodOpen, display.period(to) ?? copy.periodOpen) : copy.allRecordedDates;
  return (
    <section data-ui="NetworkExplorer" {...slot("explorerLayout")} aria-label={copy.networkExplorerHeading}>
      <p {...slot("explorerOrientation")}>{copy.explorerOrientationV1(name, param(params,"traceMode"), networkDepth(params), period)}</p>
      {trail}
      <div {...slot("explorerDiagram")}>
        <FormCheckInput id="explorer-diagram-toggle" type="checkbox" aria-controls="explorer-diagram" data-control="toggle-network-diagram" />
        <label htmlFor="explorer-diagram-toggle">{copy.explorerDiagramToggle}</label>
        <div id="explorer-diagram">{graph}</div>
      </div>
      <aside {...slot("explorerDetails")} aria-label={copy.explorerDetailHeading}>
        {detail}
        <details>
          <summary data-control="open-network-guide">{copy.explorerGuide}</summary>
          <p>{guide}{copy.separator}{copy.graphEvidenceLegend} {copy.connectionLimitation} <PublishedDataVersion /></p>
        </details>
      </aside>
      <div id="explorer-records" {...slot("explorerRecords")}>{list}</div>
    </section>
  );
}
