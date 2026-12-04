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

export function RelationshipGraph({
  edges,
  networkParams,
  graphParams = networkParams ?? {},
  placeLabel,
  anchorLabel,
  highlighted = [],
  openBranches = [],
}: {
  edges: Edge[];
  networkParams?: Params;
  graphParams?: Params;
  placeLabel?: string;
  anchorLabel?: string;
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
