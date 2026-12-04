import { ResearchPage } from "../../ui/templates/ResearchPage";
import {
  ResearchSection,
  RecordList,
  EmptyState,
} from "../../ui/primitives/ResearchContent";
import { routes } from "../../ui/navigation";
import {
  AtlasSearchForm,
  RelationshipFilterForm,
} from "../../ui/patterns/ResearchForms";
import { search, type Params } from "../../lib/research";
import { options as filterOptions } from "../../lib/research";
export default async function Search({
  searchParams,
}: {
  searchParams: Promise<Params>;
}) {
  const p = await searchParams;
  const [hits, options] = await Promise.all([search(p), filterOptions()]);
  return (
    <ResearchPage section="Research index" title="Search the atlas">
      <AtlasSearchForm placement="results" params={p} />
      <RelationshipFilterForm
        params={p}
        options={options}
        action={routes.search}
      />
      <ResearchSection
        title={
          hits.length + (hits.length === 60 ? " (first 60)" : "") + " results"
        }
      >
        {hits.length ? (
          <RecordList
            control="open-search-result"
            entries={hits.map((h) => ({
              id: h.href,
              title: h.title,
              href: h.href,
              label: h.kind,
            }))}
          />
        ) : (
          <EmptyState>
            No published records match this search and its filters.
          </EmptyState>
        )}
      </ResearchSection>
    </ResearchPage>
  );
}
