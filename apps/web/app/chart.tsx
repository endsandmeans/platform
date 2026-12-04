"use client";
import { useState } from "react";
import type { Edge } from "../lib/research";

// Equal-sized nodes on a circle. Lines open their source-backed claims.
export default function Chart({ edges }: { edges: Edge[] }) {
  const [scale, setScale] = useState(1);
  if (!edges.length) return null;
  const names = new Map<string, string>();
  edges.forEach((e) => {
    names.set(e.subject, e.src);
    names.set(e.object, e.dst);
  });
  const points = new Map(
    [...names].map(([id, name], i) => {
      const t = (i * 2 * Math.PI) / names.size - Math.PI / 2;
      return [
        id,
        { name, x: 360 + 220 * Math.cos(t), y: 200 + 132 * Math.sin(t) },
      ] as const;
    }),
  );
  return (
    <div className="chart">
      <div className="chartbar">
        <span>
          {points.size} entities · {edges.length} relationships
        </span>
        <div>
          <button
            aria-label="Zoom out"
            disabled={scale <= 1}
            onClick={() => setScale((v) => Math.max(1, v - 0.5))}
          >
            −
          </button>
          <button
            aria-label="Zoom in"
            disabled={scale >= 3}
            onClick={() => setScale((v) => Math.min(3, v + 0.5))}
          >
            +
          </button>
        </div>
      </div>
      <div className="plot" tabIndex={0} aria-label="Scrollable network graph">
        <svg
          viewBox="0 0 720 400"
          style={{ width: scale * 100 + "%" }}
          role="group"
          aria-label="Directed relationships. Select a node for its profile or a line for evidence."
        >
          <defs>
            <marker
              id="direction"
              viewBox="0 0 10 10"
              refX="10"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto"
            >
              <path d="M0 0L10 5L0 10Z" fill="currentColor" />
            </marker>
          </defs>
          {edges.map((e, i) => {
            const a = points.get(e.subject)!,
              b = points.get(e.object)!;
            const dx = b.x - a.x,
              dy = b.y - a.y,
              len = Math.hypot(dx, dy) || 1;
            const bend = 20 + (i % 3) * 9;
            const d = `M ${a.x} ${a.y} Q ${(a.x + b.x) / 2 - (dy / len) * bend} ${(a.y + b.y) / 2 + (dx / len) * bend} ${b.x - (10 * dx) / len} ${b.y - (10 * dy) / len}`;
            return (
              <a
                key={e.id}
                href={"/evidence/" + e.id}
                aria-label={e.src + " " + e.predicate + " " + e.dst}
              >
                <title>
                  {e.src} · {e.predicate} · {e.dst}
                </title>
                <path d={d} fill="none" stroke="transparent" strokeWidth="14" />
                <path
                  d={d}
                  className="edge"
                  strokeDasharray={e.predicate === "funds" ? undefined : "5 4"}
                  markerEnd="url(#direction)"
                />
              </a>
            );
          })}
          {[...points].map(([id, v]) => (
            <a key={id} href={"/entity/" + id}>
              <title>{v.name}</title>
              <circle cx={v.x} cy={v.y} r="8" />
              <text x={v.x} y={v.y + 23} textAnchor="middle">
                {v.name.length > 25 ? v.name.slice(0, 23) + "…" : v.name}
              </text>
            </a>
          ))}
        </svg>
      </div>
    </div>
  );
}
