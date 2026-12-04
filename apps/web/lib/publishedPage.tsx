import type { ReactNode } from "react";
import { hasUnreconciledImports } from "./queries/hasUnreconciledImports";
import { getPublishedDataVersion } from "./queries/getPublishedDataVersion";
import { getSourceAttributions } from "./queries/getSourceAttributions";
import { withReaderSnapshot } from "./queries/withReaderSnapshot";
import { StatusPage } from "../ui/templates/StatusPage";
import { PublishedDataFrame } from "../ui/templates/PublishedDataFrame";

// A page owns its main landmark, citations and footer. Client-side navigation
// replaces all three together, even if the document layout stays mounted.
function publishedPage<P>(
  render: (props: P) => ReactNode | Promise<ReactNode>,
) {
  return async (props: P) => {
    let readingPage = false;
    try {
      return await withReaderSnapshot(async () => {
        const version = await getPublishedDataVersion();
        const credits = await getSourceAttributions();
        const unreconciled = await hasUnreconciledImports();
        readingPage = true;
        return (
          <PublishedDataFrame version={version} credits={credits} unreconciled={unreconciled}>
            {await render(props)}
          </PublishedDataFrame>
        );
      });
    } catch (error) {
      // Redirects, missing records and page errors keep their Next.js semantics.
      if (readingPage) throw error;
      return (
        <PublishedDataFrame version={null} credits={[]}>
          <StatusPage reload />
        </PublishedDataFrame>
      );
    }
  };
}

export { publishedPage };
