import { getCurrentWatchIndex } from "./getCurrentWatchIndex";
import type { SQLOutputValue } from "./watchIndex";

export async function getCompiledProfileTransferHistory(id: string): Promise<Record<string, SQLOutputValue>[] | undefined> {
  const index = await getCurrentWatchIndex();
  if (!index) return;
  try {
    if (!index.statement("profileTransferHistoryCoverage").get()) return;
    return index.statement("profileTransferHistory").all({organization:id});
  } finally {
    index.close();
  }
}
