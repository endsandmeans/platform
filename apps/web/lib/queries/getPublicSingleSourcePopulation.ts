import catalog from "../../ui/metric-registry.json";
import { rows } from "./client";

export async function getPublicSingleSourcePopulation(): Promise<string[] | null> {
  const [population] = await rows<{organizations:string[] | null}>(
    "SELECT api.public_single_source_population($1::numeric) AS organizations",
    [catalog.single_source_committee["1"].parameters.minimumPercent], undefined, "edition",
  );
  return population?.organizations ?? null;
}
