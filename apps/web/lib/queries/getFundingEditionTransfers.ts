import { editionValue } from "../fundingEdition";
import { rows } from "./client";

type FundingPopulation = { assertions: string[]; entities: string[] };
type FundingPair = { assertion_id: string; payer: string; payee: string };
const readEdition = editionValue<FundingPopulation | null>();
const maximumTransfers = 64;

// A complete small funding population can be reused across its public views.
// One extra record signals that the reader must use the normal scoped queries.
export function getFundingEditionTransfers(edition: string): Promise<FundingPopulation | null> {
  return readEdition(edition, async () => {
    const population = await rows<FundingPair>(
      `SELECT assertion_id,payer,payee FROM api.scoped_org_transfers('funds',NULL,NULL,NULL,NULL)
       LIMIT ${maximumTransfers + 1}`, [], "small_funding_edition_transfers", "edition",
    );
    if (population.length > maximumTransfers) return null;
    return {
      assertions: population.map(row => row.assertion_id),
      entities: [...new Set(population.flatMap(row => [row.payer, row.payee]))],
    };
  });
}
