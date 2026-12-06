import type { ContestData } from "../contests";
import { getPublishedDataVersion } from "./getPublishedDataVersion";
import { collectPageEntityIds } from "./client";
import { getWatchEdition } from "./getWatchEdition";
import { readWatchIndex } from "./watchIndex";

export async function getCompiledContest(id:string):Promise<ContestData|undefined> {
  let release: Awaited<ReturnType<typeof getWatchEdition>>;
  try {
    release = await getWatchEdition();
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return;
    throw error;
  }
  if (!release || release.meta.edition !== await getPublishedDataVersion()) return;
  const index = readWatchIndex(release.directory);
  try {
    const row = index.statement("contestFirstPage").get(id);
    if (typeof row?.page !== "string") return;
    const page=JSON.parse(row.page) as ContestData;
    collectPageEntityIds(page);
    return page;
  } finally {
    index.close();
  }
}
