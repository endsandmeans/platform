import { gunzipSync } from "node:zlib";
import { collectPageEntityIds } from "./client";
import type { AttributeValue } from "./getOrganizationComparison";
import { getCurrentWatchIndex } from "./getCurrentWatchIndex";

export async function getCompiledOrganizationComparison(
  targets: string[],
): Promise<Omit<AttributeValue, "coverage">[] | undefined> {
  const index = await getCurrentWatchIndex();
  if (!index) return;
  try {
    const records = index.statement("organizationComparisons").all(JSON.stringify(targets));
    if (records.length !== targets.length) return;
    const result = records.flatMap(row => {
      if (!(row.records instanceof Uint8Array)) throw new Error("Invalid organization comparison records");
      return JSON.parse(gunzipSync(row.records).toString("utf8")) as Omit<AttributeValue, "coverage">[];
    });
    collectPageEntityIds(result);
    return result;
  } finally {
    index.close();
  }
}
