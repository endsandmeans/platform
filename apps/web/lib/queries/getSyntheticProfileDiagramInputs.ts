import { profileDiagramScope, type Edge } from "../research";
import { rows } from "./client";
import type { TransferFilingFields } from "./getDiagramTransfers";
import { getCurrentWatchIndex } from "./getCurrentWatchIndex";

type DiagramBasis = {
  small: string | null;
  medium: string | null;
  gross: string | null;
  complete: boolean;
};
type DiagramInput = TransferFilingFields & DiagramBasis & { amount: string | null };
export type LiveDiagramBasis = DiagramBasis & { payer: string; currency: string };

export async function getSyntheticProfileDiagramInputs(
  edges: Edge[], fields: TransferFilingFields[], divisions: number,
  liveBasis?: LiveDiagramBasis[],
): Promise<DiagramInput[] | undefined> {
  const transfers = edges.flatMap(({id,subject,currency,amount}) => currency ? [{id,subject,currency,amount}] : []);
  const filingFields = new Map(fields.map(row => [row.assertion_id, row]));
  const compiled = liveBasis ? undefined : await readCompiled();
  if (compiled) return compiled;

  const { payers, currencies } = profileDiagramScope(transfers);
  const basis = liveBasis ?? await rows<LiveDiagramBasis>(
    "SELECT * FROM api.synthetic_profile_diagram_basis($1::uuid[],$2::text[],$3,$4)",
    [payers,currencies,1 / divisions,2 / divisions],
  );
  const byPayerAndCurrency = new Map(basis.map(row => [`${row.payer}/${row.currency}`, row]));
  return withBasis((payer,currency) => byPayerAndCurrency.get(`${payer}/${currency}`));

  function withBasis(read: (payer: string, currency: string) => DiagramBasis | undefined) {
    const inputs: DiagramInput[] = [];
    for (const edge of transfers) {
      const filing = filingFields.get(edge.id);
      const basis = read(edge.subject,edge.currency);
      if (!filing || !basis || (edge.amount !== null && basis.small === null)) return;
      const {small,medium,gross,complete} = basis;
      inputs.push({...filing,small,medium,gross,complete,amount:edge.amount});
    }
    return inputs;
  }

  async function readCompiled() {
    const index = await getCurrentWatchIndex();
    if (!index) return;
    try {
      if (!index.statement("profileDiagramCoverage").get()) return;
      const boundary = index.statement("profileDiagramBoundary");
      const totals = index.statement("profileDiagramTotal");
      return withBasis((payer,currency) => {
        const total = totals.get(payer,currency);
        if (!total) return;
        const cutoff = boundary.get(currency);
        return {
          small: cutoff?.small == null ? null : String(cutoff.small),
          medium: cutoff?.medium == null ? null : String(cutoff.medium),
          gross: total.gross == null ? null : String(total.gross),
          complete: total.complete === 1,
        };
      });
    } finally {
      index.close();
    }
  }
}
