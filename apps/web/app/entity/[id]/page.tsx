import { publishedPage } from "../../../lib/publishedPage";
import { MissingResearchRecord } from "../../../ui/patterns/SuppressionNotice";
import { getEntityAttributes } from "../../../lib/queries/getEntityAttributes";
import { getRecordedOutcomes } from "../../../lib/queries/getRecordedOutcomes";
import { getBeneficiaryStatements } from "../../../lib/queries/getBeneficiaryStatements";
import { getStatedObjectives } from "../../../lib/queries/getStatedObjectives";
import { notFound, redirect } from "next/navigation";
import { RecordProfile } from "../../../ui/templates/RecordProfile";
import { getEntity } from "../../../lib/queries/getEntity";
import { getEntityIdentifiers } from "../../../lib/queries/getEntityIdentifiers";
import { getEntityTransferTotals } from "../../../lib/queries/getEntityTransferTotals";
import { getEntitySources } from "../../../lib/queries/getEntitySources";
import { getEntityRelationships } from "../../../lib/queries/getEntityRelationships";

import { uuid } from "../../../lib/research";
import { routes } from "../../../ui/navigation";
async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!uuid(id)) notFound();
  const [e] = await getEntity(id);
  if (!e) return <MissingResearchRecord kind="entity" id={id} />;
  if (e.kind === "campaign") redirect(routes.campaign(e.id));
  if (e.id !== id) redirect(routes.entity(e.id));
  const [
    attributes,
    events,
    beneficiaries,
    objectives,
    edges,
    identifiers,
    sources,
    transferTotals,
  ] = await Promise.all([
    getEntityAttributes("entity", id),
    getRecordedOutcomes("entity", id),
    getBeneficiaryStatements("entity", id),
    getStatedObjectives("entity", id),
    getEntityRelationships(id),
    getEntityIdentifiers(id),
    getEntitySources(id),
    e.kind === "organization"
      ? getEntityTransferTotals(id)
      : Promise.resolve([]),
  ]);
  return (
    <RecordProfile
      attributes={attributes}
      events={events}
      beneficiaries={beneficiaries}
      objectives={objectives}
      e={e}
      edges={edges}
      identifiers={identifiers}
      sources={sources}
      transferTotals={transferTotals}
      totals={[]}
    />
  );
}

export default publishedPage(Page);
