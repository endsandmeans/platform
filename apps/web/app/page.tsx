import { PublicDiscovery } from "../ui/patterns/PublicDiscovery";
import { getCompiledPublicEntry } from "../lib/queries/getCompiledPublicEntry";
import { getPublicEntryChains } from "../lib/queries/getPublicEntryChains";
import { getPublicPatternCounts } from "../lib/queries/getPublicPatternCounts";
import { getContestChoices } from "../lib/queries/getContestChoices";
import { withFocusComparisons } from "../lib/focusComparisons";
import {getMechanismLabels} from "../lib/queries/getMechanismLabels";
import { OfficialName } from "../ui/primitives/OfficialName";
import { display } from "../ui/format";
import { metricName, metricHref } from "../lib/metrics";
import { publishedPage } from "../lib/publishedPage";
import { copy } from "../ui/copy";
import { sourceCitation, calculationCitation } from "../ui/citations";
import { getRelationshipRegister } from "../lib/queries/getRelationshipRegister";
import { getRankedNetworkAnchors } from "../lib/queries/getRankedNetworkAnchors";
import { anchorMetric, networkDepth } from "../lib/discovery";
import { NetworkDiscoveryControls } from "../ui/patterns/NetworkDiscoveryControls";
import { getFilterOptions } from "../lib/queries/getFilterOptions";
import { getDiagramTransfers } from "../lib/queries/getDiagramTransfers";
import { getNetworkRelationships } from "../lib/queries/getNetworkRelationships";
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
import { getStatedObjectives } from "../lib/queries/getStatedObjectives";
import { StatedPurpose } from "../ui/patterns/StatedObjectives";
async function Home({
  searchParams,
}: {
  searchParams: Promise<Params>;
}) {
  const p = await searchParams;
  if (param(p,"scope") === "public-discovery") {
    const publicIndex = await getCompiledPublicEntry();
    const choices = await getContestChoices();
    const chains = await getPublicEntryChains(publicIndex);
    const counts = await getPublicPatternCounts(param(p,"data_version"),publicIndex);
    return (
      <ResearchPage
        section={copy.discoverySection}
        title={atlasBrand.tagline}
        description={copy.publicDiscovery.intro}
      >
        <PublicDiscovery choices={choices} chains={chains} counts={counts}/>
      </ResearchPage>
    );
  }
  const metric = anchorMetric(p),
    depth = networkDepth(p);
  const [edges, anchors, options, coverage, entities] = await Promise.all([
    getRelationshipRegister(p),
    getRankedNetworkAnchors(p),
    getFilterOptions(),
    getHomepageCoverageCounts(),
    getDirectoryEntities(),
  ]);
  const anchor = anchors[0];
  const scope = {
    ...p,
    basis: "documented",
    depth: String(depth),
    order: metric,
  };
  const [featured, objectives] = await Promise.all([
    anchor ? getNetworkRelationships(scope, anchor.id, depth) : [],
    getStatedObjectives("entity", [...anchors.map(e => e.id), ...entities.map(e => e.id), ...edges.slice(0, 24).flatMap(e => [e.subject, e.object])]),
  ]);
  const tableEdges = await withFocusComparisons(edges.slice(0,24),p);
  const drawing = await getDiagramTransfers(featured.slice(0,12),scope);
  const labels=await getMechanismLabels(drawing.flatMap(e=>[e.subject,e.object]),scope,param(p,"data_version"));
  return (
    <ResearchPage section={copy.discoverySection} title={atlasBrand.tagline} description={copy.discoveryDescription}>
      <ResearchSection id="research-records" title={copy.publicDiscovery.research}>
        <MetricGroup
          unreconciled={coverage.some(row => row.unreconciled)}
          entries={coverage.map((row) => [
            metricName(row.metric),
            display.number(row.value),
            calculationCitation(row.metric),
          ])}
        />
      </ResearchSection>
      <RelationshipFilterForm params={p} options={options} />
      <NetworkDiscoveryControls params={p} options={options} />
      <DiscoveryColumns
        network={
          <ResearchSection
            title={copy.featuredNetworkHeading}
            action={
              featured.length > 0 && (
                <ResearchLink
                  control="explore-featured-network"
                  href={researchLink(routes.network, scope, {
                    focus: anchor.id,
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
                <RelationshipGraph labels={labels} anchorLabel={anchor.name} anchorId={anchor.id} edges={drawing} objectives={objectives} graphParams={scope} placeLabel={options.find(o => o.key === "place" && o.value === param(p, "place"))?.label ?? undefined} />
                <SupportingText>{copy.featuredNetworkScope}</SupportingText>
              </>
            ) : (
              <EmptyState>{copy.filteredNetworkEmpty}</EmptyState>
            )}
          </ResearchSection>
        }
        anchors={
          <ResearchSection title={copy.rankedNetworkAnchorsHeading}>
            <SupportingText>{copy.networkRankDescription}</SupportingText>
            {anchors.length ? (
              <RecordList
                order={metric}
                ranked
                control="open-ranked-network"
                entries={anchors.map((a) => ({
                  id: a.id,
                  citation: calculationCitation(metric, { ...p, anchor: a.id }),
                  title: <OfficialName entity={a.id} name={a.name}/>,
                  titleCitation: sourceCitation(a),
                  href: researchLink(routes.network, scope, {
                    focus: a.id,
                    after: "",
                  }),
                  description: copy.markUnreconciled(copy.networkRankScore(a.score, metricName(metric)), a.unreconciled),
                  detail: <StatedPurpose records={objectives} entity={a.id} />,
                  measure: { value: a.score, max: anchors[0].score },
                }))}
              />
            ) : (
              <EmptyState>{copy.noRankedNetworks}</EmptyState>
            )}
            <ResearchLink
              control="open-ranking-methodology"
              href={metricHref(metric)}
            >
              {copy.rankingMethodLink}
            </ResearchLink>
          </ResearchSection>
        }
      />
      <ResearchSection title={copy.relationshipRegisterHeading}>
        <RelationshipTable objectives={objectives} params={p} edges={tableEdges} />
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
              order="name_order"
              directory
              control="open-directory-entity"
              entries={entities.map((e) => ({
                id: e.id,
                titleCitation: sourceCitation(e),
                citation: sourceCitation(e.type_evidence),
                title: e.name,
                href: profile(e),
                description: e.kind,
                detail: <StatedPurpose records={objectives} entity={e.id} />,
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

export default publishedPage(Home, routes.atlas);
