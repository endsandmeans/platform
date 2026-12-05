import { OfficialName } from "../primitives/OfficialName";
import type { Edge, Entity, Params } from "../../lib/research";
import { Nav } from "../primitives/bootstrap";
import { ResearchLink } from "../primitives/ResearchLink";
import { networkInspectionLink } from "../navigation";
import { copy } from "../copy";
import { slot } from "../appearance";

export function NetworkTrail({anchor, trail, edges, params}: {anchor: Entity; trail: string[]; edges: Edge[]; params: Params}) {
  const names = new Map([[anchor.id, anchor.name]]);
  for (const edge of edges) {
    names.set(edge.subject, edge.src);
    names.set(edge.object, edge.dst);
  }
  return (
    <Nav as="nav" data-ui="NetworkTrail" {...slot("explorerBreadcrumbs")} aria-label={copy.explorerTrail}>
      {trail.map((id, i) => <ResearchLink key={id} control="reopen-explorer-step" current={i === trail.length - 1}
        href={networkInspectionLink({...params, trail:trail.slice(0,i+1).join(".")}, "entity."+id)}>
        <OfficialName entity={id} name={names.get(id) ?? ""}/>
      </ResearchLink>)}
    </Nav>
  );
}
