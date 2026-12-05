import type { Edge } from "./research";

export function diagramLines(records: Edge[], expanded: boolean, selection: string, highlighted: string[], trail: string[]) {
  const trailPairs = new Set<string>();
  for (let step = 1; step < trail.length; step++) {
    trailPairs.add(trail[step - 1] + "/" + trail[step]);
    trailPairs.add(trail[step] + "/" + trail[step - 1]);
  }
  const smaller = records.filter(edge => edge.diagram?.small_share && selection !== "claim." + edge.id
    && !highlighted.includes(edge.id) && !trailPairs.has(edge.subject + "/" + edge.object));
  const grouped = new Set(smaller.map(edge => edge.id));
  return {smaller, edges: expanded ? records : records.filter(edge => !grouped.has(edge.id))};
}
