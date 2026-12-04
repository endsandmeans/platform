"use client";
import { useId } from "react";
import { Graph } from "@visx/network";
import { ScaleSVG } from "@visx/responsive";
import { LinePath, Bar } from "@visx/shape";
import { MarkerArrow } from "@visx/marker";
import { Text } from "@visx/text";
import { curveLinear } from "@visx/curve";
import { slot, componentOptions } from "../appearance";
import { ResearchLink } from "../primitives/ResearchContent";
import { graphLayout } from "./graphSettings";

type Point = { x: number; y: number };
type Destination = { href: string; accessibleName: string };
export type DrawingNode = Destination &
  Point & {
    label: string;
    anchor: boolean;
    control: "inspect-network-node" | "open-graph-node";
  };
export type DrawingLink = Destination & {
  label: string;
  amount: string | null;
  labelX: number;
  labelY: number;
  points: Point[];
  funding: boolean;
  highlighted: boolean;
  control: "inspect-network-edge" | "inspect-graph-edge";
};

function renderNode({ node }: { node: DrawingNode }) {
  return (
    <g {...(node.anchor ? slot("graphAnchorNode") : undefined)}>
      <ResearchLink
        control={node.control}
        href={node.href}
        accessibleName={node.accessibleName}
      >
        <Bar
          x={-graphLayout.nodeWidth / 2}
          y={-graphLayout.nodeHeight / 2}
          width={graphLayout.nodeWidth}
          height={graphLayout.nodeHeight}
        />
        <Text {...componentOptions.graphNodeLabel}>{node.label}</Text>
      </ResearchLink>
    </g>
  );
}

export function RelationshipGraphDrawing({
  nodes,
  links,
  width,
  height,
}: {
  nodes: DrawingNode[];
  links: DrawingLink[];
  width: number;
  height: number;
}) {
  const marker = useId();
  function renderLink({ link }: { link: DrawingLink }) {
    return (
      <g {...slot(link.highlighted ? "networkPathEdge" : "graphEvidenceEdge")}>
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
            markerEnd={"url(#" + marker + ")"}
            strokeDasharray={
              link.funding ? undefined : graphLayout.nonfinancialDashes
            }
          />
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
  return (
    <div data-ui="RelationshipGraphDrawing" data-graph-width={width} {...slot("graphDrawing")}>
      <ScaleSVG width={width} height={height} {...componentOptions.graphScale}>
        <MarkerArrow id={marker} {...componentOptions.graphArrow} />
        <Graph
          graph={{ nodes, links }}
          linkComponent={renderLink}
          nodeComponent={renderNode}
        />
      </ScaleSVG>
    </div>
  );
}
