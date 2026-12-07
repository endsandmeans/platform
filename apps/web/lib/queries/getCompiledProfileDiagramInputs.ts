import type { Edge } from "../research";
import type { TransferFilingFields } from "./getDiagramTransfers";
import { getCurrentWatchIndex } from "./getCurrentWatchIndex";

type DiagramInput = TransferFilingFields & {
  amount: string | null;
  small: string | null;
  medium: string | null;
  gross: string | null;
  complete: boolean;
};

export async function getCompiledProfileDiagramInputs(
  edges: Edge[], fields: TransferFilingFields[],
): Promise<DiagramInput[] | undefined> {
  const index = await getCurrentWatchIndex();
  if (!index) return;
  try {
    if (!index.statement("profileDiagramCoverage").get()) return;
    const boundary = index.statement("profileDiagramBoundary");
    const totals = index.statement("profileDiagramTotal");
    const filed = new Map(fields.map(row => [row.assertion_id, row]));
    const inputs: DiagramInput[] = [];
    for (const edge of edges) {
      if (!edge.currency) continue;
      const filing = filed.get(edge.id);
      const cutoff = boundary.get(edge.currency);
      const total = totals.get(edge.subject, edge.currency);
      if (!filing || !total || (edge.amount !== null && !cutoff)) return;
      inputs.push({
        ...filing,
        amount: edge.amount,
        small: cutoff?.small == null ? null : String(cutoff.small),
        medium: cutoff?.medium == null ? null : String(cutoff.medium),
        gross: total.gross == null ? null : String(total.gross),
        complete: total.complete === 1,
      });
    }
    return inputs;
  } finally {
    index.close();
  }
}
