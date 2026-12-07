import { gunzipSync } from "node:zlib";
import { collectPageEntityIds } from "./client";
import { getCurrentWatchIndex } from "./getCurrentWatchIndex";
import type { MechanismLabel } from "./getMechanismLabels";

export async function getCompiledMechanismLabels(ids: string[]): Promise<MechanismLabel[] | undefined> {
  const index = await getCurrentWatchIndex();
  if (!index) return;
  try {
    if (!index.statement("publicEntry").get()) return;
    const records = index.statement("organizationMechanisms").all(JSON.stringify(ids));
    const labels = records.map(row => {
      if (!(row.label instanceof Uint8Array)) throw new Error("Invalid compiled mechanism label");
      return JSON.parse(gunzipSync(row.label).toString("utf8")) as MechanismLabel;
    });
    collectPageEntityIds(labels);
    return labels;
  } finally {
    index.close();
  }
}
