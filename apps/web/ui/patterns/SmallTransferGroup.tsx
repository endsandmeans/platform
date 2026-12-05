import { OfficialName } from "../primitives/OfficialName";
import type { Edge, Params } from "../../lib/research";
import { copy } from "../copy";
import { display } from "../format";
import { researchLink, networkInspectionLink, queryValue, routes } from "../navigation";
import { slot } from "../appearance";
import { ResearchLink, MetricMethodLink } from "../primitives/ResearchContent";
import { ListGroup, ListGroupItem } from "../primitives/bootstrap";
import { SourceMarker } from "../primitives/Citations";
import { sourceCitation } from "../citations";

export function SmallTransferGroup({edges, params, expanded, destination}: {
  edges: Edge[]; params: Params; expanded: boolean; destination: string;
}) {
  if (!edges.length) return null;
  const groups = new Map<string, Edge[]>();
  for (const edge of edges) {
    const key = edge.subject + "/" + edge.currency;
    const group = groups.get(key) ?? [];
    group.push(edge);
    groups.set(key, group);
  }
  const next = {...params, smaller: expanded ? "" : "show"};
  const href = destination === routes.network && queryValue(params,"inspect")
    ? networkInspectionLink(next,queryValue(params,"inspect"))
    : researchLink(destination,next,{});
  return (
    <div data-ui="SmallTransferGroup" {...slot("diagramSmallTransfers")}>
      {[...groups].map(([key, records]) => (
        <details key={key}>
          <summary data-control="list-smaller-transfers">
            {copy.smallerTransferCount(records.length)}{copy.separator}<OfficialName entity={records[0].subject} name={records[0].src}/>{copy.separator}{records[0].currency}
          </summary>
          <ListGroup as="ul">{records.map(edge => <ListGroupItem as="li" key={edge.id}>
            <OfficialName entity={edge.subject} name={edge.src}/>{copy.separator}<OfficialName entity={edge.object} name={edge.dst}/>{copy.separator}
            {display.currency(edge.amount,edge.currency!,copy.amountUndisclosed)}
            <SourceMarker citation={sourceCitation(edge)} />
          </ListGroupItem>)}</ListGroup>
        </details>
      ))}
      <ResearchLink control="toggle-smaller-transfer-lines" href={href}>{expanded ? copy.collapseSmallerLines : copy.drawSmallerLines}</ResearchLink>
      <MetricMethodLink metric="transfer_diagram" />
    </div>
  );
}
