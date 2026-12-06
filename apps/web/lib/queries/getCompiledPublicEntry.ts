import type { PublicChainStep } from "../publicChain";
import { collectPageEntityIds } from "./client";
import type { MechanismId } from "../mechanismMethods";
import { getPublishedDataVersion } from "./getPublishedDataVersion";
import { getWatchEdition } from "./getWatchEdition";
import { readWatchIndex } from "./watchIndex";

export type PublicEntryIndex = {chains:PublicChainStep[][];counts:Partial<Record<MechanismId,string>>};

export async function getCompiledPublicEntry():Promise<PublicEntryIndex|undefined> {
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
    const row = index.statement("publicEntry").get();
    if (typeof row?.page !== "string") return;
    const page = JSON.parse(row.page) as PublicEntryIndex;
    collectPageEntityIds(page.chains);
    return page;
  } finally {
    index.close();
  }
}
