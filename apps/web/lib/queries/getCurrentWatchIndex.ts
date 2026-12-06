import { getPublishedDataVersion } from "./getPublishedDataVersion";
import { getWatchEdition } from "./getWatchEdition";
import { readWatchIndex } from "./watchIndex";

// Use only immutable data compiled for the current database snapshot.
export async function getCurrentWatchIndex(): Promise<ReturnType<typeof readWatchIndex> | undefined> {
  let release: Awaited<ReturnType<typeof getWatchEdition>>;
  try {
    release = await getWatchEdition();
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return;
    throw error;
  }
  if (release && release.meta.edition === await getPublishedDataVersion()) {
    return readWatchIndex(release.directory);
  }
}
