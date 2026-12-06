import type {MechanismLabel} from "../../lib/queries/getMechanismLabels";
import { diagramLines } from "../../lib/diagramLines";
import { graphlib, layout } from "@dagrejs/dagre";
import type { StatedObjective } from "../../lib/queries/getStatedObjectives";
import { SmallTransferGroup } from "./SmallTransferGroup";
import type { Edge } from "../../lib/research";
import { networkInspectionLink, queryValue, routes, type Params } from "../navigation";
import { selectionTrail } from "../../lib/selectionTrail";
import { graphDescription } from "../graphDescription";
import { type OpenBranch } from "../../lib/networkBranches";
import { display } from "../format";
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
  labelWidth: number,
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
    const reach = labelWidth / 2;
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
  edges: inputEdges, labels=[],
  objectives = [],
  networkParams,
  graphParams = networkParams ?? {},
  destination = networkParams ? routes.network : routes.atlas,
  placeLabel,
  anchorLabel,
  anchorId,
  selection,
  trail = [],
  highlighted = [],
  openBranches = [],
}: {
  edges: Edge[]; labels?:MechanismLabel[];
  objectives?: StatedObjective[];
  networkParams?: Params;
  graphParams?: Params;
  destination?: string;
  placeLabel?: string;
  anchorLabel?: string;
  anchorId?: string;
  selection?: string;
  trail?: string[];
  highlighted?: string[];
  openBranches?: OpenBranch[];
}) {
  if (!inputEdges.length) return null;
  const expanded = graphParams.smaller === "show";
  const { smaller, edges } = diagramLines(inputEdges,expanded,queryValue(graphParams,"inspect"),highlighted,trail);
  const graph = new graphlib.Graph({ directed: true, multigraph: true });
  graph.setGraph({ ...graphLayout.spacing });
  const names = new Map<string, string>();
  for (const edge of edges) {
    names.set(edge.subject, edge.diagram?.undisclosed_payer ? copy.undisclosedPayerNode : edge.src);
    names.set(edge.object, edge.dst);
  }
  const mechanisms = new Map<string,Map<MechanismLabel["method"],Pick<MechanismLabel,"method"|"scope_count">>>();
  for (const {entity_id,method,scope_count} of labels) {
    if (!names.has(entity_id)) continue;
    const badges = mechanisms.get(entity_id) ?? new Map();
    badges.set(method,{method,scope_count});
    mechanisms.set(entity_id,badges);
  }
  const extraHeight=Math.max(0,...Array.from(mechanisms.values(),list=>list.size))*graphLayout.mechanismLineHeight*2;
  for (const id of names.keys())
    graph.setNode(id, {
      width: graphLayout.nodeWidth,
      height: graphLayout.nodeHeight+extraHeight,
    });
  for (const edge of edges) {
    const age = copy.documentationLabel(edge.documentation, true);
    const label = [edge.diagram?.category_label ?? edge.diagram?.category, edge.classification + (edge.challenged ? copy.relationshipChallengeSuffix : ""), age].filter(Boolean).join(copy.separator);
    const amount = edge.currency ? display.currency(edge.amount, edge.currency, copy.amountUndisclosed) : null;
    const width = Math.max(graphLayout.evidenceLabel.width,
      label.length * graphLayout.labelCharacterWidth, (amount?.length ?? 0) * graphLayout.amountCharacterWidth
    ) + graphLayout.labelPadding;
    graph.setEdge(edge.subject, edge.object, { ...graphLayout.evidenceLabel, width, label, amount }, edge.id);
  }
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
      id,
      mechanisms:Array.from(mechanisms.get(id)?.values() ?? []),
      objective: objectives.find(record => record.entity_id === id && record.form !== "not_disclosed")?.statement,
      anchor: id === anchorId,
      accessibleName:
        label === name ? name : copy.graphAccessibleName(label, name),
      control: networkParams ? "inspect-network-node" : "open-graph-node",
      href: networkParams
        ? networkInspectionLink({ ...networkParams, trail: selectionTrail(anchorId ?? id, id, edges, [...trail, id].join(".")).join(".") }, "entity." + id)
        : routes.entity(id),
    };
  });
  const links: DrawingLink[] = edges.map((edge) => {
    const route = graph.edge(edge.subject, edge.object, edge.id);
    const { amount, label } = route;
    return {
      from: edge.subject, to: edge.object,
      band: edge.diagram?.band,
      amount,
      points: elbowRoute(
        route.points,
        graph.node(edge.subject),
        graph.node(edge.object),
        route.x,
        route.width,
      ),
      label,
      labelWidth: route.width,
      labelX: route.x,
      labelY: route.y,
      funding: Boolean(edge.currency) || edge.predicate === "funds",
      highlighted: highlighted.includes(edge.id),
      control: networkParams ? "inspect-network-edge" : "inspect-graph-edge",
      href: networkParams
        ? networkInspectionLink(networkParams, "claim." + edge.id)
        : routes.evidence(edge.id),
      accessibleName:
        [edge.src, edge.predicate.replaceAll("_", " "), edge.dst].join(" ") +
        (amount ? copy.separator + amount : "") +
        copy.separator +
        [label,edge.diagram?.quoted_purpose,edge.diagram?.indicator].filter(Boolean).join(copy.separator),
    };
  });
  const { width, height } = graph.graph();
  return (
    <div data-ui="RelationshipGraph">
      <SmallTransferGroup edges={smaller} params={graphParams} expanded={expanded} destination={destination} />
      {edges.length > 0 && (
      <RelationshipGraphViewport
        summary={graphDescription(graphParams, anchorLabel, placeLabel, openBranches)}
        entities={nodes.length}
        relationships={links.length}
        highlighted={links.some((link) => link.highlighted)}
        focus={nodes.some((node) => node.anchor)}
      >
        <RelationshipGraphDrawing
          selection={selection}
          trail={trail}
          nodes={nodes}
          links={links}
          width={width}
          height={height}
        />
      </RelationshipGraphViewport>
      )}
    </div>
  );
}
