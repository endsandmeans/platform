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
import {
  discovery,
  param,
  profile,
  type Params,
  type Entity,
} from "../lib/research";
import { rows, demo } from "../lib/db";
export default async function Home({
  searchParams,
}: {
  searchParams: Promise<Params>;
}) {
  const p = await searchParams;
  const [[edges, campaigns, options, featured], coverage, entities] =
    await Promise.all([
      discovery(p),
      rows<{
        entities: number;
        records: number;
        claims: number;
      }>(`SELECT (SELECT count(*) FROM api.entity) entities,
      (SELECT count(*) FROM api.source) records,(SELECT count(*) FROM api.relationship) claims`),
      rows<Entity>(
        "SELECT id,kind,name FROM api.entity ORDER BY name,id LIMIT 12",
      ),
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
  const view = coverage[0];
  return (
    <ResearchPage
      section="Discovery atlas"
      title={atlasBrand.tagline}
      description="Explore documented relationships and trace each connection to its source."
      summary={<MetricGroup entries={Object.entries(view)} />}
    >
      <RelationshipFilterForm params={p} options={options} />
      <DiscoveryColumns
        network={
          <ResearchSection
            title="Network explorer"
            action={
              featured.length > 0 && (
                <ResearchLink
                  control="explore-featured-network"
                  href={researchLink(routes.network, p, {
                    focus: commonNode,
                    after: "",
                  })}
                >
                  Explore network
                </ResearchLink>
              )
            }
          >
            {featured.length ? (
              <>
                <RelationshipGraph edges={featured} />
                <SupportingText>
                  Centered on the entity with the most matching relationships.
                  Up to 12 edges shown.
                </SupportingText>
              </>
            ) : (
              <EmptyState>
                No relationships meet these filters. Organization filings can be
                explored below.
              </EmptyState>
            )}
          </ResearchSection>
        }
        campaigns={
          <ResearchSection title="Campaigns">
            <SupportingText>
              Ordered by distinct matching relationships touching documented
              members.
            </SupportingText>
            {campaigns.length ? (
              <RecordList
                ranked
                control="open-ranked-campaign"
                entries={campaigns.map((c) => ({
                  id: c.id,
                  title: c.name,
                  href: profile(c),
                  description: c.links + " links",
                }))}
              />
            ) : (
              <EmptyState>No documented campaign memberships match.</EmptyState>
            )}
            <ResearchLink
              control="open-ranking-methodology"
              href={routes.methodology}
            >
              How results are ordered
            </ResearchLink>
          </ResearchSection>
        }
      />
      <ResearchSection title="Relationship register">
        <RelationshipTable edges={edges.slice(0, 24)} />
        {edges.length === 25 && (
          <ResearchLink
            control="next-relationships-page"
            href={researchLink(routes.atlas, p, { after: edges[23].id })}
          >
            Next relationships
          </ResearchLink>
        )}
      </ResearchSection>
      {!filterFields.some((k) => param(p, k)) && (
        <ResearchSection title="Entity directory">
          <SupportingText>
            First 12 published names, alphabetically.{" "}
            {demo
              ? "Synthetic register."
              : "Coverage is limited to imported records."}
          </SupportingText>
          {entities.length ? (
            <RecordList
              directory
              control="open-directory-entity"
              entries={entities.map((e) => ({
                id: e.id,
                title: e.name,
                href: profile(e),
                description: e.kind,
              }))}
            />
          ) : (
            <EmptyState>No organization records have been imported.</EmptyState>
          )}
        </ResearchSection>
      )}
    </ResearchPage>
  );
}
