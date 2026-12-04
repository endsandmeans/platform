import { graphlib, layout } from "@dagrejs/dagre";
import type { Edge } from "../../lib/research";
import { networkInspectionLink, routes, type Params } from "../navigation";
import { copy } from "../copy";
import { graphLayout } from "./graphSettings";
import {
  RelationshipGraphDrawing,
  type DrawingNode,
  type DrawingLink,
} from "./RelationshipGraphDrawing";
import { RelationshipGraphViewport } from "./RelationshipGraphViewport";

export function RelationshipGraph({
  edges,
  networkParams,
  highlighted = [],
}: {
  edges: Edge[];
  networkParams?: Params;
  highlighted?: string[];
}) {
  if (!edges.length) return null;
  const graph = new graphlib.Graph({ directed: true, multigraph: true });
  graph.setGraph({ ...graphLayout.spacing });
  const names = new Map<string, string>();
  for (const edge of edges) {
    names.set(edge.subject, edge.src);
    names.set(edge.object, edge.dst);
  }
  for (const id of names.keys())
    graph.setNode(id, {
      width: graphLayout.nodeWidth,
      height: graphLayout.nodeHeight,
    });
  for (const edge of edges)
    graph.setEdge(
      edge.subject,
      edge.object,
      { ...graphLayout.evidenceLabel },
      edge.id,
    );
  layout(graph);
  const nodes: DrawingNode[] = [...names].map(([id, name]) => {
    const { x, y } = graph.node(id);
    const label =
      name.length > graphLayout.labelCharacters
        ? name.slice(0, graphLayout.labelCharacters - 1) + "…"
        : name;
    return {
      x,
      y,
      label,
      accessibleName:
        label === name ? name : copy.graphAccessibleName(label, name),
      control: networkParams ? "inspect-network-node" : "open-graph-node",
      href: networkParams
        ? networkInspectionLink(networkParams, "entity." + id)
        : routes.entity(id),
    };
  });
  const links: DrawingLink[] = edges.map((edge) => {
    const route = graph.edge(edge.subject, edge.object, edge.id);
    const ageLabel = copy.documentationLabel(edge.documentation, true);
    return {
      points: route.points,
      label: ageLabel,
      labelX: route.x,
      labelY: route.y,
      funding: edge.predicate === "funds",
      highlighted: highlighted.includes(edge.id),
      control: networkParams ? "inspect-network-edge" : "inspect-graph-edge",
      href: networkParams
        ? networkInspectionLink(networkParams, "claim." + edge.id)
        : routes.evidence(edge.id),
      accessibleName:
        [edge.src, edge.predicate.replaceAll("_", " "), edge.dst].join(" ") +
        copy.separator +
        ageLabel,
    };
  });
  const { width, height } = graph.graph();
  return (
    <div data-ui="RelationshipGraph">
      <RelationshipGraphViewport
        entities={nodes.length}
        relationships={links.length}
      >
        <RelationshipGraphDrawing
          nodes={nodes}
          links={links}
          width={width}
          height={height}
        />
      </RelationshipGraphViewport>
    </div>
  );
}
