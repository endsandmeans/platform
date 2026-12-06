import { getFocusComparisons } from "./queries/getFocusComparisons";
import type { Edge, Params } from "./research";

export async function withFocusComparisons(edges: Edge[], params: Params) {
  const ids = edges.filter(edge => edge.currency && !edge.challenged && edge.classification === "documented").map(edge => edge.id);
  const comparisons = await getFocusComparisons(ids, params);
  return comparisons.size ? edges.map(edge => ({...edge, focusComparison: comparisons.get(edge.id)})) : edges;
}
