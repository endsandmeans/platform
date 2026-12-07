import { getCurrentWatchIndex } from "./getCurrentWatchIndex";
import type { SourcePointer } from "./types";

type PublicationSourceContext = {
  coverage: string | null;
  credits: (SourcePointer & { attribution: string })[];
};

export async function getCompiledPublicationSourceContext(): Promise<PublicationSourceContext | undefined> {
  const index = await getCurrentWatchIndex();
  if (!index) return;
  try {
    const row = index.statement("publicationSourceContext").get();
    if (!row) return;
    if (typeof row.payload !== "string") throw new Error("Invalid compiled publication sources");
    return JSON.parse(row.payload) as PublicationSourceContext;
  } finally {
    index.close();
  }
}
