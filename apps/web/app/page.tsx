import { CitedValue } from "../ui/primitives/Citations";
import { copy } from "../ui/copy";
import { sourceCitation, calculationCitation } from "../ui/citations";
import { getRelationshipRegister } from "../lib/queries/getRelationshipRegister";
import { getRankedCampaigns } from "../lib/queries/getRankedCampaigns";
import { getFilterOptions } from "../lib/queries/getFilterOptions";
import { getFeaturedNetwork } from "../lib/queries/getFeaturedNetwork";
import { getHomepageCoverageCounts } from "../lib/queries/getHomepageCoverageCounts";
import { getDirectoryEntities } from "../lib/queries/getDirectoryEntities";
import { atlasBrand } from "../ui/brand";
import { ResearchPage } from "../ui/templates/ResearchPage";
import { routes, researchLink, filterFields } from "../ui/navigation";
import {
  ResearchSection,
  ResearchLink,
  MetricGroup,
  SupportingText,
  EmptyState,
  DiscoveryColumns,
  RecordList,
} from "../ui/primitives/ResearchContent";
import { RelationshipGraph } from "../ui/patterns/RelationshipGraph";
import { RelationshipTable } from "../ui/patterns/RelationshipTable";
import { RelationshipFilterForm } from "../ui/patterns/ResearchForms";
import { param, profile, type Params } from "../lib/research";
import { demo } from "../lib/dataset";
export default async function Home({
  searchParams,
}: {
  searchParams: Promise<Params>;
}) {
  const p = await searchParams;
  const [edges, campaigns, options, featured, coverage, entities] =
    await Promise.all([
      getRelationshipRegister(p),
      getRankedCampaigns(p),
      getFilterOptions(),
      getFeaturedNetwork(p),
      getHomepageCoverageCounts(),
      getDirectoryEntities(),
    ]);
  const counts = new Map<string, number>();
  featured.forEach((edge) =>
    [edge.subject, edge.object].forEach((id) =>
      counts.set(id, (counts.get(id) ?? 0) + 1),
    ),
  );
  const commonNode = [...counts].sort(
    (a, b) => b[1] - a[1] || a[0].localeCompare(b[0]),
  )[0]?.[0];

  return (
    <ResearchPage
      section={copy.discoverySection}
      title={atlasBrand.tagline}
      description={copy.discoveryDescription}
      summary={
        <MetricGroup
          entries={coverage.map((row) => [
            copy.coverageMetricLabels[row.metric],
            row.value,
            calculationCitation(row.metric),
          ])}
        />
      }
    >
      <RelationshipFilterForm params={p} options={options} />
      <DiscoveryColumns
        network={
          <ResearchSection
            title={copy.featuredNetworkHeading}
            action={
              featured.length > 0 && (
                <ResearchLink
                  control="explore-featured-network"
                  href={researchLink(routes.network, p, {
                    focus: commonNode,
                    after: "",
                  })}
                >
                  {copy.exploreNetworkAction}
                </ResearchLink>
              )
            }
          >
            {featured.length ? (
              <>
                <RelationshipGraph edges={featured} />
                <SupportingText>{copy.featuredNetworkScope}</SupportingText>
              </>
            ) : (
              <EmptyState>{copy.filteredNetworkEmpty}</EmptyState>
            )}
          </ResearchSection>
        }
        campaigns={
          <ResearchSection title={copy.rankedCampaignsHeading}>
            <SupportingText>{copy.campaignRankingDescription}</SupportingText>
            {campaigns.length ? (
              <RecordList
                ranked
                control="open-ranked-campaign"
                entries={campaigns.map((c) => ({
                  id: c.id,
                  citation: calculationCitation("rank", {
                    ...p,
                    campaign: c.id,
                  }),
                  title: (
                    <CitedValue value={c.name} citation={sourceCitation(c)} />
                  ),
                  href: profile(c),
                  description: c.links + copy.campaignLinksSuffix,
                }))}
              />
            ) : (
              <EmptyState>{copy.campaignRankingEmpty}</EmptyState>
            )}
            <ResearchLink
              control="open-ranking-methodology"
              href={routes.methodology}
            >
              {copy.rankingMethodLink}
            </ResearchLink>
          </ResearchSection>
        }
      />
      <ResearchSection title={copy.relationshipRegisterHeading}>
        <RelationshipTable edges={edges.slice(0, 24)} />
        {edges.length === 25 && (
          <ResearchLink
            control="next-relationships-page"
            href={researchLink(routes.atlas, p, { after: edges[23].id })}
          >
            {copy.nextRelationshipsAction}
          </ResearchLink>
        )}
      </ResearchSection>
      {!filterFields.some((k) => param(p, k)) && (
        <ResearchSection title={copy.directoryHeading}>
          <SupportingText>
            {copy.directoryDescription}{" "}
            {demo ? copy.syntheticDirectoryScope : copy.publicDirectoryScope}
          </SupportingText>
          {entities.length ? (
            <RecordList
              directory
              control="open-directory-entity"
              entries={entities.map((e) => ({
                id: e.id,
                citation: sourceCitation(e),
                title: e.name,
                href: profile(e),
                description: e.kind,
              }))}
            />
          ) : (
            <EmptyState>{copy.directoryEmpty}</EmptyState>
          )}
        </ResearchSection>
      )}
    </ResearchPage>
  );
}
