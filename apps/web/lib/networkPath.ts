import type { Edge } from "./research";
import { branchLimits } from "./networkBranches";

export const traceModes = [
  "outgoing",
  "incoming",
  "outgoing-transfers",
  "incoming-transfers",
] as const;
export type TraceMode = (typeof traceModes)[number];
export function traceMode(value: string): TraceMode | null {
  if (!value) return "outgoing";
  return traceModes.find((mode) => mode === value) ?? null;
}
// Breadth-first traversal returns one shortest path. Sorted assertion identities
// break equal-length ties independently of branch insertion and display order.
export function findVisiblePath(
  edges: Edge[],
  focus: string,
  target: string,
  mode: TraceMode,
): Edge[] {
  if (!target || target === focus) return [];
  const incoming = mode.startsWith("incoming"),
    money = mode.endsWith("-transfers");
  const adjacent = new Map<string, Edge[]>();
  for (const edge of [...edges] /* metric:path_order */.sort((a, b) => a.id.localeCompare(b.id))) {
    if (
      money &&
      (!edge.currency ||
        edge.challenged ||
        edge.classification !== "documented")
    )
      continue;
    const from = incoming ? edge.object : edge.subject;
    const group = adjacent.get(from);
    if (group) group.push(edge);
    else adjacent.set(from, [edge]);
  }
  const seen = new Set([focus]),
    queue = [{ node: focus, steps: [] as Edge[] }];
  for (const { node, steps } of queue) {
    if (steps.length >= branchLimits.distance) continue;
    for (const edge of adjacent.get(node) ?? []) {
      const next = incoming ? edge.subject : edge.object;
      if (seen.has(next)) continue;
      const path = [...steps, edge];
      if (next === target) return path;
      seen.add(next);
      queue.push({ node: next, steps: path });
    }
  }
  return [];
}
export function networkDrawing(edges: Edge[], path: Edge[], limit: number) {
  if (!path.length) return edges.slice(0, limit);
  const selected = new Set(path.map((e) => e.id));
  return [...path, ...edges.filter((e) => !selected.has(e.id))].slice(0, limit);
}
