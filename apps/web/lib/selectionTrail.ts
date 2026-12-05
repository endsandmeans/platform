import type { Edge } from "./research";
import { uuid } from "./research";

// Follow only displayed relationships. The path is navigation, so it may traverse
// either end of a transfer and never asserts that funds followed the breadcrumb.
export function selectionTrail(anchor: string, selection: string, edges: Edge[], requested: string) {
  const adjacent = new Map<string, Set<string>>();
  for (const edge of edges) {
    for (const [from, to] of [[edge.subject, edge.object], [edge.object, edge.subject]]) {
      if (!adjacent.has(from)) adjacent.set(from, new Set());
      adjacent.get(from)!.add(to);
    }
  }
  const path = requested.split(".").slice(0, 4);
  if (path[0] === anchor && path.at(-1) === selection && requested === path.join(".") &&
      new Set(path).size === path.length && path.every((id, i) => uuid(id) && (!i || adjacent.get(path[i - 1])?.has(id)))) return path;
  const seen = new Set([anchor]);
  const queue = [[anchor]];
  for (const steps of queue) {
    const at = steps.at(-1)!;
    if (at === selection) return steps;
    if (steps.length >= 4) continue;
    for (const next of adjacent.get(at) ?? []) {
      if (seen.has(next)) continue;
      seen.add(next);
      queue.push([...steps, next]);
    }
  }
  return [anchor];
}


// Include the selected trail in the bounded drawing, even when its records fall
// beyond the first page of assertions. Preserve a separately traced money path.
export function trailDrawingEdges(edges: Edge[], trail: string[], traced: Edge[]) {
  const required = new Map(traced.map(edge => [edge.id, edge]));
  for (let step = 1; step < trail.length; step++) {
    const from = trail[step - 1], to = trail[step];
    const link = edges.find(edge => (edge.subject === from && edge.object === to) ||
      (edge.subject === to && edge.object === from));
    if (link) required.set(link.id, link);
  }
  return [...required.values()];
}
