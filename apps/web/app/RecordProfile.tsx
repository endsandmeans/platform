import { ResearchPage } from "../ui/templates/ResearchPage";
import { routes, researchLink } from "../ui/navigation";
import {
  ResearchSection,
  ResearchLink,
  MetricGroup,
  SupportingText,
  EmptyState,
  RecordList,
} from "../ui/primitives/ResearchContent";
import { RelationshipGraph } from "../ui/patterns/RelationshipGraph";
import { RelationshipTable } from "../ui/patterns/RelationshipTable";
import { notFound, redirect } from "next/navigation";
import { rows } from "../lib/db";
import {
  edgeSelect,
  human,
  uuid,
  type Edge,
  type Entity,
} from "../lib/research";
type Total = {
  currency: string;
  gross_known: string | null;
  external_known: string | null;
  internal_known: string | null;
  outgoing_known: string | null;
  unknown_amounts: string;
};
export async function RecordProfile({
  id,
  campaign,
}: {
  id: string;
  campaign: boolean;
}) {
  if (!uuid(id)) notFound();
  const [e] = await rows<Entity>("SELECT * FROM api.entity WHERE id=$1", [id]);
  if (!e || (campaign && e.kind !== "campaign")) notFound();
  if (!campaign && e.kind === "campaign") redirect(routes.campaign(id));
  const [edges, sources, totals] = await Promise.all([
    rows<Edge>(
      edgeSelect + " WHERE r.subject=$1 OR r.object=$1 ORDER BY r.id LIMIT 50",
      [id],
    ),
    rows<{ id: string; publisher: string; source_key: string }>(
      `SELECT s.* FROM api.entity_source x JOIN api.source s ON s.id=x.source_id
      WHERE x.entity_id=$1 ORDER BY s.publisher,s.source_key,s.version DESC LIMIT 50`,
      [id],
    ),
    campaign
      ? rows<Total>("SELECT * FROM api.campaign_totals($1)", [id])
      : Promise.resolve([]),
  ]);
  return (
    <ResearchPage section={human(e.kind) + " profile"} title={e.name}>
      {campaign && (
        <ResearchSection title="Documented financial flows">
          <SupportingText>
            Current documented membership · all recorded dates · original
            currencies. Each subtotal includes known amounts only.
          </SupportingText>
          {totals.map((t) => (
            <MetricGroup
              key={t.currency}
              title={t.currency}
              entries={[
                ["Gross transfers", t.gross_known],
                ["Incoming external funding", t.external_known],
                ["Internal transfers", t.internal_known],
                ["Leaving the campaign", t.outgoing_known],
                ["Records with unknown amounts", t.unknown_amounts],
              ].map(([k, v]) => [k!, v ?? "No known amount"])}
            />
          ))}
          {!totals.length && (
            <EmptyState>
              No published transactions cross or fall within this boundary.
            </EmptyState>
          )}
        </ResearchSection>
      )}
      <ResearchSection
        title="Connected records"
        action={
          edges.length > 0 && (
            <ResearchLink
              control="explore-profile-network"
              href={researchLink(routes.network, {}, { focus: id })}
            >
              Explore connections
            </ResearchLink>
          )
        }
      >
        <RelationshipGraph edges={edges.slice(0, 12)} />
        <RelationshipTable edges={edges} />
      </ResearchSection>
      <ResearchSection title="Source records">
        {sources.length ? (
          <RecordList
            control="open-profile-source"
            entries={sources.map((s) => ({
              id: s.id,
              title: s.publisher + " · " + s.source_key,
              href: routes.source(s.id),
            }))}
          />
        ) : (
          <SupportingText>
            Individual relationship citations are available through the evidence
            links above.
          </SupportingText>
        )}
      </ResearchSection>
    </ResearchPage>
  );
}
