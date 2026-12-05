"use client";
import { PublishedDataVersion } from "../primitives/PublishedDataVersion";
import { copy } from "../copy";
import { appearance, slot, componentOptions } from "../appearance";
import { SourceMarker } from "../primitives/Citations";
import { displayedRecordsCitation } from "../citations";
import { useState, type ReactNode } from "react";
import { TransformWrapper, TransformComponent } from "react-zoom-pan-pinch";
import { Card, CardHeader, ButtonGroup, Button } from "../primitives/bootstrap";
import { graphZoom } from "./graphSettings";
export function RelationshipGraphViewport({
  children,
  entities,
  summary,
  relationships,
  highlighted = false,
  focus = false,
}: {
  children: ReactNode;
  summary: string;
  entities: number;
  relationships: number;
  highlighted?: boolean;
  focus?: boolean;
}) {
  const [scale, setScale] = useState<number | null>(null);
  return (
    <Card
      id="network-records"
      data-ui="RelationshipGraphViewport"
      {...slot("networkCard")}
    >
      <CardHeader {...slot("graphCaption")}>
        {summary}{copy.separator}{copy.graphEvidenceLegend} {copy.connectionLimitation} <PublishedDataVersion />
      </CardHeader>
      <TransformWrapper
        minScale={graphZoom.minimum}
        maxScale={graphZoom.maximum}
        onInit={({ state }) => setScale(state.scale)}
        onTransform={(_, state) => setScale(state.scale)}
      >
        {({ zoomIn, zoomOut }) => (
          <>
            <CardHeader {...slot("networkToolbar")}>
              <span>
                {copy.graphCounts(entities, relationships)}
                <SourceMarker
                  citation={displayedRecordsCitation("drawn_graph_counts","network-records", true)}
                />
              </span>
              <span {...slot("graphLegend")}>
                {focus && (
                  <span {...slot("graphLegendFocus")}>{copy.graphLegendFocus}</span>
                )}
                <span {...slot("graphLegendFunding")}>{copy.graphLegendFunding}</span>
                <span {...slot("graphLegendOther")}>{copy.graphLegendOther}</span>
                {highlighted && (
                  <span {...slot("graphLegendPath")}>{copy.graphLegendPath}</span>
                )}
              </span>
              <ButtonGroup
                {...slot("networkZoomControls")}
                role="group"
                aria-label={copy.graphZoomGroup}
              >
                <Button
                  data-control="zoom-network-out"
                  aria-label={copy.zoomOutLabel}
                  {...componentOptions.graphZoomButton}
                  disabled={scale === null || scale <= graphZoom.minimum}
                  onClick={() => zoomOut(graphZoom.step)}
                >
                  {copy.zoomOutSymbol}
                </Button>
                <Button
                  data-control="zoom-network-in"
                  aria-label={copy.zoomInLabel}
                  {...componentOptions.graphZoomButton}
                  disabled={scale === null || scale >= graphZoom.maximum}
                  onClick={() => zoomIn(graphZoom.step)}
                >
                  {copy.zoomInSymbol}
                </Button>
              </ButtonGroup>
            </CardHeader>
            <TransformComponent
              wrapperClass={appearance.graphZoomFrame}
              contentClass={appearance.graphZoomContent}
              contentProps={{
                role: "group",
                "aria-label": copy.directedGraphLabel,
                ...{ "data-slot": "graphZoomContent" },
              }}
              wrapperProps={{
                ...{ "data-slot": "graphZoomFrame" },
                "aria-label": copy.graphViewportLabel,
                role: "region",
                tabIndex: 0,
              }}
            >
              {children}
            </TransformComponent>
          </>
        )}
      </TransformWrapper>
    </Card>
  );
}
