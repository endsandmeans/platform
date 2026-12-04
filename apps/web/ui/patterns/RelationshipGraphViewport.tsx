"use client";
import { appearance, slot, componentOptions } from "../appearance";
import { useState } from "react";
import { TransformWrapper, TransformComponent } from "react-zoom-pan-pinch";
import { Button } from "../primitives/bootstrap";
import { graphZoom } from "./graphSettings";
export function RelationshipGraphViewport({
  svg,
  entities,
  relationships,
}: {
  svg: string;
  entities: number;
  relationships: number;
}) {
  const [scale, setScale] = useState<number>(graphZoom.minimum);
  return (
    <div data-ui="RelationshipGraphViewport" {...slot("networkCard")}>
      <TransformWrapper
        minScale={graphZoom.minimum}
        maxScale={graphZoom.maximum}
        onTransform={(_, state) => setScale(state.scale)}
      >
        {({ zoomIn, zoomOut }) => (
          <>
            <div {...slot("networkToolbar")}>
              <span>
                {entities} entities · {relationships} relationships
              </span>
              <div
                {...slot("networkZoomControls")}
                role="group"
                aria-label="Network zoom"
              >
                <Button
                  data-control="zoom-network-out"
                  aria-label="Zoom out"
                  {...componentOptions.graphZoomButton}
                  disabled={scale <= graphZoom.minimum}
                  onClick={() => zoomOut(graphZoom.step)}
                >
                  −
                </Button>
                <Button
                  data-control="zoom-network-in"
                  aria-label="Zoom in"
                  {...componentOptions.graphZoomButton}
                  disabled={scale >= graphZoom.maximum}
                  onClick={() => zoomIn(graphZoom.step)}
                >
                  +
                </Button>
              </div>
            </div>
            <TransformComponent
              wrapperClass={appearance.graphZoomFrame}
              contentClass={appearance.graphZoomContent}
              contentProps={{
                role: "group",
                "aria-label": "Directed relationships",
                ...{ "data-slot": "graphZoomContent" },
              }}
              wrapperProps={{
                ...{ "data-slot": "graphZoomFrame" },
                "aria-label": "Scrollable network graph",
                role: "region",
                tabIndex: 0,
              }}
            >
              <div
                {...slot("graphDrawing")}
                dangerouslySetInnerHTML={{ __html: svg }}
              />
            </TransformComponent>
          </>
        )}
      </TransformWrapper>
    </div>
  );
}
