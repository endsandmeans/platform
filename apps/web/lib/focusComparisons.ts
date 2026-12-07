import { getFocusComparisons } from "./queries/getFocusComparisons";
import type { Edge, Params } from "./research";

export async function withFocusComparisons(edges: Edge[], params: Params, reviewedProfilePage = false) {
  const transfers = edges.filter(edge => edge.currency && !edge.challenged && edge.classification === "documented");
  const comparisons = await getFocusComparisons(
    transfers.map(edge => edge.id), params, undefined, reviewedProfilePage ? transfers : undefined,
  );
  return comparisons.size ? edges.map(edge => ({...edge, focusComparison: comparisons.get(edge.id)})) : edges;
}
