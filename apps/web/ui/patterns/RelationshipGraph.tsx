import { appearance } from "../appearance";
import { copy } from "../copy";
import { instance, type Graph } from "@viz-js/viz";
import sanitizeHtml from "sanitize-html";
import type { Edge } from "../../lib/research";
import { networkInspectionLink, routes, type Params } from "../navigation";
import { graphLayout } from "./graphSettings";
import { RelationshipGraphViewport } from "./RelationshipGraphViewport";
let engine: ReturnType<typeof instance> | undefined;
export async function RelationshipGraph({
  edges,
  networkParams,
  highlighted = [],
}: {
  edges: Edge[];
  networkParams?: Params;
  highlighted?: string[];
}) {
  if (!edges.length) return null;
  const nodeHref = (id: string) =>
    networkParams
      ? networkInspectionLink(networkParams, "entity." + id)
      : routes.entity(id);
  const edgeHref = (id: string) =>
    networkParams
      ? networkInspectionLink(networkParams, "claim." + id)
      : routes.evidence(id);
  const names = new Map<string, string>();
  const links = new Map<
    string,
    {
      label: string;
      control:
        | "open-graph-node"
        | "inspect-graph-edge"
        | "inspect-network-node"
        | "inspect-network-edge";
    }
  >();
  for (const edge of edges) {
    names.set(edge.subject, edge.src);
    names.set(edge.object, edge.dst);
    links.set(edgeHref(edge.id), {
      label: [edge.src, edge.predicate.replaceAll("_", " "), edge.dst].join(
        " ",
      ),
      control: networkParams ? "inspect-network-edge" : "inspect-graph-edge",
    });
  }
  const graph: Graph = {
    directed: true,
    graphAttributes: {
      bgcolor: "transparent",
      mindist: graphLayout.circularSpacing,
    },
    nodeAttributes: {
      shape: "box",
      fixedsize: true,
      width: graphLayout.nodeWidth,
      height: graphLayout.nodeHeight,
      fontname: "sans-serif",
      fontsize: graphLayout.nodeFontSize,
    },
    nodes: [...names].map(([id, name]) => {
      const label =
        name.length > graphLayout.labelCharacters
          ? name.slice(0, graphLayout.labelCharacters - 1) + "…"
          : name;
      links.set(nodeHref(id), {
        label: label === name ? name : copy.graphAccessibleName(label, name),
        control: networkParams ? "inspect-network-node" : "open-graph-node",
      });
      return {
        name: id,
        attributes: { label, URL: nodeHref(id), tooltip: name },
      };
    }),
    edges: edges.map((e) => ({
      tail: e.subject,
      head: e.object,
      attributes: {
        URL: edgeHref(e.id),
        class: highlighted.includes(e.id) ? appearance.networkPathEdge : "",
        style: e.predicate === "funds" ? "solid" : "dashed",
      },
    })),
  };
  const renderer = await (engine ??= instance());
  const output = renderer.renderString(graph, {
    engine: graphLayout.engine,
    format: "svg_inline",
  });
  // Admit only drawing elements and exact local record URLs from this result set.
  const svg = sanitizeHtml(output, {
    allowedTags: [
      "svg",
      "g",
      "title",
      "polygon",
      "path",
      "a",
      "ellipse",
      "text",
      "polyline",
    ],
    allowedAttributes: {
      svg: ["viewBox"],
      g: ["class", "transform"],
      a: ["href", "aria-label", "data-control"],
      polygon: ["fill", "stroke", "points"],
      path: ["d", "fill", "stroke", "stroke-dasharray"],
      ellipse: ["cx", "cy", "rx", "ry"],
      polyline: ["points", "stroke", "fill"],
      text: ["text-anchor", "x", "y", "font-size", "font-family"],
    },
    parser: { lowerCaseAttributeNames: false },
    transformTags: {
      a: (_tag, attrs) => {
        const href = attrs["xlink:href"],
          target = links.get(href);
        const attribs: Record<string, string> = {};
        if (target)
          Object.assign(attribs, {
            href,
            "aria-label": target.label,
            "data-control": target.control,
          });
        return { tagName: "a", attribs };
      },
    },
  });
  return (
    <div data-ui="RelationshipGraph">
      <RelationshipGraphViewport
        svg={svg}
        entities={names.size}
        relationships={edges.length}
      />
    </div>
  );
}
