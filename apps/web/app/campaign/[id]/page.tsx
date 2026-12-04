import { getStatedObjectives } from "../../../lib/queries/getStatedObjectives";
import { getCampaignDeclarations } from "../../../lib/queries/getCampaignDeclarations";
import { notFound } from "next/navigation";
import { RecordProfile } from "../../../ui/templates/RecordProfile";
import { getEntity } from "../../../lib/queries/getEntity";
import { getEntityIdentifiers } from "../../../lib/queries/getEntityIdentifiers";
import { getEntitySources } from "../../../lib/queries/getEntitySources";
import { getEntityRelationships } from "../../../lib/queries/getEntityRelationships";
import { getCampaignFinancialTotals } from "../../../lib/queries/getCampaignFinancialTotals";
import { uuid } from "../../../lib/research";

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!uuid(id)) notFound();
  const [e] = await getEntity(id);
  if (!e) notFound();
  if (e.kind !== "campaign") notFound();
  const [objectives, edges, identifiers, sources, totals, declarations] =
    await Promise.all([
      getStatedObjectives("entity", id),
      getEntityRelationships(id),
      getEntityIdentifiers(id),
      getEntitySources(id),
      getCampaignFinancialTotals(id),
      getCampaignDeclarations(id),
    ]);
  return (
    <RecordProfile
      objectives={objectives}
      e={e}
      edges={edges}
      identifiers={identifiers}
      sources={sources}
      totals={totals}
      declarations={declarations}
    />
  );
}
