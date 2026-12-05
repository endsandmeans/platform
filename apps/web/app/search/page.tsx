import {getMechanismLabels} from "../../lib/queries/getMechanismLabels";
import { getOrganizationComparison } from "../../lib/queries/getOrganizationComparison";
import { getOrderedOrganizationAttribute } from "../../lib/queries/getOrderedOrganizationAttribute";
import { OrganizationAttributes, OrderedOrganizationAttribute } from "../../ui/patterns/OrganizationAttributes";
import { EntityPurposes } from "../../ui/patterns/StatedObjectives";
import { getStatedObjectives } from "../../lib/queries/getStatedObjectives";
import { LastDocumented } from "../../ui/patterns/LastDocumented";
import { display } from "../../ui/format";
import { publishedPage } from "../../lib/publishedPage";
import { copy } from "../../ui/copy";
import { CitedValue } from "../../ui/primitives/Citations";
import { sourceCitation, displayedRecordsCitation } from "../../ui/citations";
import { searchRecords } from "../../lib/queries/searchRecords";
import { getFilterOptions } from "../../lib/queries/getFilterOptions";
import { ResearchPage } from "../../ui/templates/ResearchPage";
import {
  ResearchSection,
  RecordList,
  ResearchLink,
  EmptyState,
} from "../../ui/primitives/ResearchContent";
import { researchLink, routes } from "../../ui/navigation";
import {
  AtlasSearchForm,
  RelationshipFilterForm,
} from "../../ui/patterns/ResearchForms";
import { param, type Params } from "../../lib/research";

async function Search({
  searchParams,
}: {
  searchParams: Promise<Params>;
}) {
  const p = await searchParams;
  if (param(p,"attribute")) {
    const ordered = await getOrderedOrganizationAttribute(p);
    if (ordered) return <ResearchPage section={copy.searchIndexSection} title={copy.searchPageTitle}>
      <AtlasSearchForm placement="results" params={p} /><OrderedOrganizationAttribute result={ordered} />
    </ResearchPage>;
  }
  const [{ hits, next }, options] = await Promise.all([
    searchRecords(p),
    getFilterOptions(),
  ]);
  const labels=await getMechanismLabels(hits.filter(row=>row.kind==="organization").map(row=>row.id),p,param(p,"data_version"));
  const comparison = await getOrganizationComparison(hits.filter(row=>row.kind==="organization").map(row=>row.id),p);
  const objectives = await getStatedObjectives("entity", hits.flatMap(row => row.entities?.map(e => e.id) ?? []));
  return (
    <ResearchPage
      section={copy.searchIndexSection}
      title={copy.searchPageTitle}
    >
      <AtlasSearchForm placement="results" params={p} />
      <RelationshipFilterForm
        params={p}
        options={options}
        action={routes.search}
      />
      <ResearchSection
        id="search-results"
        title={
          <CitedValue
            value={copy.searchResultsCount(hits.length)}
            citation={displayedRecordsCitation(
              "search_page_count",
              "search-results",
              Boolean(next || param(p, "after")),
            )}
          />
        }
      >
        {hits.length ? (
          <RecordList
            order="search_order"
            control="open-search-result"
            entries={hits.map((h) => ({
              id: h.href,
              citation: sourceCitation(h),
              detail: <><OrganizationAttributes labels={labels} ids={[h.id]} rows={comparison} /><EntityPurposes entities={h.entities} records={objectives} showNames={h.destination === "evidence"} /></>,
              title: display.statement(h.title_parts, h.title),
              titleCitation: h.title_evidence ? sourceCitation(h.title_evidence) : undefined,
              href: h.href,
              label: h.type_evidence ? (
                <CitedValue value={h.kind} citation={sourceCitation(h.type_evidence)} />
              ) : h.documentation ? (
                <>{h.kind}{copy.separator}<LastDocumented date={h.documentation} citedSourceId={h.source_id} assertionId={h.assertion_id} /></>
              ) : h.kind,
              description: h.historical_name
                ? copy.searchMatchedField(
                    copy.historicalNameMatch,
                    h.historical_name,
                  )
                : h.objective_ordinal
                  ? h.matched_value
                  : h.matched_field && h.matched_value
                    ? copy.searchMatchedField(h.matched_field, h.matched_value)
                    : undefined,
            }))}
          />
        ) : (
          <EmptyState>{copy.noSearchResults}</EmptyState>
        )}
        {next && (
          <ResearchLink
            control="next-search-results"
            href={researchLink(routes.search, p, { after: next })}
          >
            {copy.searchNextPageAction}
          </ResearchLink>
        )}
        {param(p, "after") && (
          <ResearchLink
            control="first-search-results"
            href={researchLink(routes.search, p, { after: "" })}
          >
            {copy.searchFirstPageAction}
          </ResearchLink>
        )}
      </ResearchSection>
    </ResearchPage>
  );
}

export default publishedPage(Search, routes.search);
