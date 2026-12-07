import type { ReactNode } from "react";
import { routes } from "../ui/navigation";
import { metricVersion } from "./metrics";
import { focusMethodAvailable } from "./focusMethod";
import { redirect } from "next/navigation";
import { hasUnreconciledImports } from "./queries/hasUnreconciledImports";
import { getPageIdentifiers } from "./queries/getPageIdentifiers";
import { getFilingCoverage } from "./queries/getFilingCoverage";
import { getCompiledPublicationSourceContext } from "./queries/getCompiledPublicationSourceContext";
import { getPublishedDataVersion } from "./queries/getPublishedDataVersion";
import { getSourceAttributions } from "./queries/getSourceAttributions";
import { withReaderSnapshot } from "./queries/withReaderSnapshot";
import { StatusPage } from "../ui/templates/StatusPage";
import { PublishedDataFrame } from "../ui/templates/PublishedDataFrame";
import { comparisonDay, matchesSharedView, sharedViewHref } from "../ui/sharedView";
import type { Params } from "./research";

type RouteProps = { params?: Promise<{ id: string }>; searchParams?: Promise<Params> };

function publishedPage<P>(
  render: (props: P) => ReactNode | Promise<ReactNode>,
  destination?: string | ((id: string) => string),
) {
  return async (props: P & RouteProps) => {
    const params = (await props.searchParams) ?? {};
    const path = typeof destination === "function"
      ? destination((await props.params)!.id) : destination;
    const day = comparisonDay(params);
    let readingPage = false;
    try {
      return await withReaderSnapshot(async () => {
        const version = await getPublishedDataVersion();
        const share = path && sharedViewHref(path, params, { version, day });
        const treeUnavailable = path?.startsWith(routes.fundingTree("")) && (
          (params.tree_version !== undefined && params.tree_version !== metricVersion("funding_tree")) ||
          (params.tree_page_version !== undefined && params.tree_page_version !== metricVersion("funding_tree_page")));
        const publicOrderUnavailable = path === routes.atlas && (
          (params.chain_order_version !== undefined && params.chain_order_version !== metricVersion("recent_large_chains")) ||
          (params.pattern_order_version !== undefined && params.pattern_order_version !== metricVersion("public_pattern_frequency")));
        if (share && (!focusMethodAvailable(params) || treeUnavailable || publicOrderUnavailable || (params.data_version !== undefined && params.data_version !== version) || (params.as_of !== undefined && params.as_of !== day)))
          return <PublishedDataFrame version={null} credits={[]}><StatusPage availableEdition={share} /></PublishedDataFrame>;
        if (share && !matchesSharedView(share, params)) {
          readingPage = true;
          redirect(share);
        }
        const sourceContext = await getCompiledPublicationSourceContext();
        const [coverage, credits, unreconciled] = await Promise.all([
          sourceContext ? sourceContext.coverage : getFilingCoverage(),
          sourceContext?.credits ?? getSourceAttributions(),
          hasUnreconciledImports(),
        ]);
        readingPage = true;
        const content=await render(props);
        const identifiers=await getPageIdentifiers();
        return (
          <PublishedDataFrame identifiers={identifiers} version={version} coverage={coverage} day={day} share={share} credits={credits} unreconciled={unreconciled}>
            {content}
          </PublishedDataFrame>
        );
      }, day);
    } catch (error) {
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
