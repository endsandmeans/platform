"use client";
import type {MechanismLabel} from "../../lib/queries/getMechanismLabels";
import {MechanismGraphLabels} from "./MechanismLabels";
import { useOfficialIdentifiers,identifierText } from "../primitives/OfficialName";
import { useId, useState } from "react";
import { Graph } from "@visx/network";
import { ScaleSVG } from "@visx/responsive";
import { LinePath, Bar } from "@visx/shape";
import { MarkerArrow } from "@visx/marker";
import { Text } from "@visx/text";
import { curveLinear } from "@visx/curve";
import { slot, componentOptions } from "../appearance";
import { ResearchLink } from "../primitives/ResearchContent";
import { graphLayout, objectiveLines } from "./graphSettings";

type Point = { x: number; y: number };
type Destination = { href: string; accessibleName: string };
export type DrawingNode = Destination &
  Point & {
    id: string;
    objective?: string; mechanisms?:Pick<MechanismLabel,"method"|"scope_count">[];
    label: string;
    anchor: boolean;
    control: "inspect-network-node" | "open-graph-node";
  };
export type DrawingLink = Destination & {
  label: string;
  from: string;
  to: string;
  band?: import("../../lib/queries/getDiagramTransfers").TransferMark["band"];
  amount: string | null;
  labelWidth: number;
  labelX: number;
  labelY: number;
  points: Point[];
  funding: boolean;
  highlighted: boolean;
  control: "inspect-network-edge" | "inspect-graph-edge";
};

function RenderNode({ node }: { node: DrawingNode & { muted: boolean } }) {
  const official=identifierText(useOfficialIdentifiers().get(node.id));
  const descriptionId = useId();
  return (
    <g data-node={node.id} data-muted={node.muted} {...(node.anchor ? slot("graphAnchorNode") : undefined)}>
      {node.objective && <desc id={descriptionId}>{node.objective}</desc>}
      <ResearchLink
        describedBy={node.objective ? descriptionId : undefined}
        control={node.control}
        href={node.href}
        accessibleName={official ? node.accessibleName+" "+official : node.accessibleName}
      >
        <Bar
          x={-graphLayout.nodeWidth / 2}
          y={-graphLayout.nodeHeight / 2}
          width={graphLayout.nodeWidth}
          height={graphLayout.nodeHeight}
        />
        <Text {...componentOptions.graphNodeLabel} y={node.objective ? -14 : 0}>{node.label}</Text>
      </ResearchLink>
      {official && <Text {...componentOptions.graphNodeLabel} y={node.objective ? -28 : 15} {...slot("graphOfficialIdentifier")}>{official}</Text>}
      {node.mechanisms?.length ? <MechanismGraphLabels labels={node.mechanisms}/> : null}
      {node.objective && <g aria-hidden="true" {...slot("diagramObjective")}>{objectiveLines(node.objective).map((line, index) =>
          <Text key={index} textAnchor="middle" y={4 + index * 13}>{line}</Text>
        )}</g>}
    </g>
  );
}


function renderLink({link}: { link: DrawingLink & {onTrail:boolean; muted:boolean; marker:string} }) {
    return (
      <g data-amount-band={link.band} data-trail={link.onTrail} data-muted={link.muted} {...slot(link.highlighted ? "networkPathEdge" : "graphEvidenceEdge")}>
        <ResearchLink
          control={link.control}
          href={link.href}
          accessibleName={link.accessibleName}
        >
          <LinePath
            data={link.points}
            x={(point) => point.x}
            y={(point) => point.y}
            curve={curveLinear}
            markerEnd={"url(#" + link.marker + ")"}
            strokeDasharray={
              link.band === "undisclosed" ? graphLayout.nonfinancialDashes : link.funding ? undefined : graphLayout.nonfinancialDashes
            }
          />
          {link.band === "undisclosed" && <LinePath {...slot("diagramUndisclosedInterior")}
            data={link.points} x={point => point.x} y={point => point.y} curve={curveLinear}
            strokeDasharray={graphLayout.nonfinancialDashes} />}
          <Bar {...slot("graphLabelHitTarget")} aria-hidden="true" x={link.labelX-link.labelWidth/2}
            y={link.labelY-graphLayout.evidenceLabel.height/2} width={link.labelWidth} height={graphLayout.evidenceLabel.height} />
          {link.amount && (
            <g {...slot("graphAmountLabel")}>
              <Text
                x={link.labelX}
                y={link.labelY - graphLayout.labelLineOffset}
                {...componentOptions.graphAmountLabel}
              >
                {link.amount}
              </Text>
            </g>
          )}
          {link.amount && " "}
          <Text
            x={link.labelX}
            y={link.amount ? link.labelY + graphLayout.labelLineOffset : link.labelY}
            {...componentOptions.graphEvidenceLabel}
          >
            {link.label}
          </Text>
        </ResearchLink>
      </g>
    );
  }

export function RelationshipGraphDrawing({
  selection, trail = [],
  nodes,
  links,
  width,
  height,
}: {
  selection?: string; trail?: string[];
  nodes: DrawingNode[];
  links: DrawingLink[];
  width: number;
  height: number;
}) {
  const marker = useId();
  const [hovered, setHovered] = useState<string>();
  const [focused, setFocused] = useState<string>();
  const active = focused ?? hovered ?? selection;
  const neighbors = new Set([active]);
  for (const link of links) {
    if (link.from === active) neighbors.add(link.to);
    if (link.to === active) neighbors.add(link.from);
  }
  const decoratedNodes = nodes.map(node => ({
    ...node, muted:Boolean(active && !node.anchor && !neighbors.has(node.id) && !trail.includes(node.id))
  }));
  const decoratedLinks = links.map(link => {
    const onTrail = trail.some((id, i) => i > 0 && ((id === link.to && trail[i-1] === link.from) || (id === link.from && trail[i-1] === link.to)));
    return {...link, marker, onTrail, muted:Boolean(active && link.from !== active && link.to !== active && !onTrail)};
  });
  const nodeId = (target: EventTarget | null) => target instanceof Element ? target.closest("[data-node]")?.getAttribute("data-node") ?? undefined : undefined;
  return (
    <div onPointerOver={e => setHovered(nodeId(e.target))} onPointerLeave={() => setHovered(undefined)}
      onFocus={e => setFocused(nodeId(e.target))} onBlur={e => setFocused(nodeId(e.relatedTarget))}
      data-ui="RelationshipGraphDrawing" data-graph-width={width} {...slot("graphDrawing")}>
      <ScaleSVG width={width} height={height} {...componentOptions.graphScale}>
        <MarkerArrow id={marker} {...componentOptions.graphArrow} />
        <Graph
          graph={{ nodes:decoratedNodes, links:decoratedLinks }}
          linkComponent={renderLink}
          nodeComponent={RenderNode}
        />
      </ScaleSVG>
    </div>
  );
}
