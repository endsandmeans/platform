import { graphlib, layout } from "@dagrejs/dagre";
import type { Edge } from "../../lib/research";
import { networkInspectionLink, routes, type Params } from "../navigation";
import { date } from "../../lib/research";
import { anchorMetric, networkDepth, usesDocumentedEvidence } from "../../lib/discovery";
import { branchLimits, type OpenBranch } from "../../lib/networkBranches";
import { metricName } from "../../lib/metrics";
import { display } from "../format";
import { queryValue } from "../navigation";
import { copy } from "../copy";
import { graphLayout } from "./graphSettings";
import {
  RelationshipGraphDrawing,
  type DrawingNode,
  type DrawingLink,
} from "./RelationshipGraphDrawing";
import { RelationshipGraphViewport } from "./RelationshipGraphViewport";

type Point = { x: number; y: number };
// Route each assertion with right-angle turns through the slot Dagre reserved for its label.
// Ports keep Dagre's vertical spread so parallel assertions stay separate.
function elbowRoute(
  points: Point[],
  source: Point,
  target: Point,
  labelX: number,
): Point[] {
  const direction = Math.sign(target.x - source.x);
  if (points.length < 2) return points;
  if (!direction) {
    // Dagre routes loops around their node. Keep the lane but square its diagonal legs.
    return points.flatMap((point, index) => index === 0 ? [point] :
      [{ x: point.x, y: points[index - 1].y }, point]);
  }
  const half = graphLayout.nodeHeight / 2 - graphLayout.portInset;
  const port = (node: Point, y: number, side: number) => ({
    x: node.x + side * (graphLayout.nodeWidth / 2),
    y: Math.min(node.y + half, Math.max(node.y - half, y)),
  });
  const start = port(source, points[0].y, direction);
  const end = port(target, points[points.length - 1].y, -direction);
  const inner = points.slice(1, -1);
  if (inner.length === 1) {
    const trunk = inner[0].y;
    const reach = graphLayout.evidenceLabel.width / 2;
    const near = labelX - direction * reach;
    const far = labelX + direction * reach;
    const clamp = (x: number) =>
      direction > 0
        ? Math.min(end.x - graphLayout.stub, Math.max(start.x + graphLayout.stub, x))
        : Math.max(end.x + graphLayout.stub, Math.min(start.x - graphLayout.stub, x));
    return [
      start,
      { x: clamp(near), y: start.y },
      { x: clamp(near), y: trunk },
      { x: clamp(far), y: trunk },
      { x: clamp(far), y: end.y },
      end,
    ];
  }
  const route = [start, ...inner, end];
  return route.flatMap((point, i) => {
    if (i === 0) return [point];
    const previous = route[i - 1];
    const turn = (previous.x + point.x) / 2;
    return [{ x: turn, y: previous.y }, { x: turn, y: point.y }, point];
  });
}

export function RelationshipGraph({
  edges,
  networkParams,
  graphParams = networkParams ?? {},
  placeLabel,
  anchorLabel,
  anchorId,
  highlighted = [],
  openBranches = [],
}: {
  edges: Edge[];
  networkParams?: Params;
  graphParams?: Params;
  placeLabel?: string;
  anchorLabel?: string;
  anchorId?: string;
  highlighted?: string[];
  openBranches?: OpenBranch[];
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
      anchor: id === anchorId,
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
      points: elbowRoute(
        route.points,
        graph.node(edge.subject),
        graph.node(edge.object),
        route.x,
      ),
      label: [edge.classification + (edge.challenged ? copy.relationshipChallengeSuffix : ""), ageLabel].filter(Boolean).join(copy.separator),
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
        [edge.classification, edge.challenged ? copy.relationshipChallengeSuffix : "", ageLabel].filter(Boolean).join(copy.separator),
    };
  });
  const from = date(queryValue(graphParams, "from"));
  const to = date(queryValue(graphParams, "to"));
  const scope = copy.networkScopeSummary(
    anchorLabel ? copy.graphAnchor(anchorLabel) : copy.graphScopeLabel,
    networkDepth(graphParams),
    from || to
      ? copy.networkPeriodRange(display.period(from) ?? copy.periodOpen, display.period(to) ?? copy.periodOpen)
      : copy.allRecordedDates,
    placeLabel || queryValue(graphParams, "place") || copy.allRecordedPlaces,
    queryValue(graphParams, "role") || copy.allGeographicRoles,
    queryValue(graphParams, "category") || copy.graphAllRelationshipTypes,
  );
  const evidence = usesDocumentedEvidence(graphParams)
    ? copy.graphRankedEvidenceScope(metricName(anchorMetric(graphParams)))
    : copy.graphAllEvidenceClasses;
  const details = [scope, evidence];
  if (openBranches.length) {
    details.push(copy.graphExpandedScope(openBranches.map(branch => branch.name), branchLimits.distance));
  }
  const { width, height } = graph.graph();
  return (
    <div data-ui="RelationshipGraph">
      <RelationshipGraphViewport
        summary={details.join(copy.separator)}
        entities={nodes.length}
        relationships={links.length}
        highlighted={links.some((link) => link.highlighted)}
        focus={nodes.some((node) => node.anchor)}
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
