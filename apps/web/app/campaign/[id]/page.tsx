import {getMechanismLabels} from "../../../lib/queries/getMechanismLabels";
import { routes } from "../../../ui/navigation";
import { publishedPage } from "../../../lib/publishedPage";
import { MissingResearchRecord } from "../../../ui/patterns/SuppressionNotice";
import { getEntityAttributes } from "../../../lib/queries/getEntityAttributes";
import { getRecordedOutcomes } from "../../../lib/queries/getRecordedOutcomes";
import { getBeneficiaryStatements } from "../../../lib/queries/getBeneficiaryStatements";
import { getStatedObjectives } from "../../../lib/queries/getStatedObjectives";
import { getCampaignDeclarations } from "../../../lib/queries/getCampaignDeclarations";
import { notFound } from "next/navigation";
import { RecordProfile } from "../../../ui/templates/RecordProfile";
import { getEntity } from "../../../lib/queries/getEntity";
import { getEntityIdentifiers } from "../../../lib/queries/getEntityIdentifiers";
import { getEntitySources } from "../../../lib/queries/getEntitySources";
import { getEntityRelationships } from "../../../lib/queries/getEntityRelationships";
import { getCampaignFinancialTotals } from "../../../lib/queries/getCampaignFinancialTotals";
import { uuid, type Params } from "../../../lib/research";

async function Page({
  params, searchParams,
}: {
  params: Promise<{ id: string }>; searchParams: Promise<Params>;
}) {
  const { id } = await params;
  if (!uuid(id)) notFound();
  const [e] = await getEntity(id);
  if (!e) return <MissingResearchRecord kind="entity" id={id} />;
  if (e.kind !== "campaign") notFound();
  const [
    attributes,
    events,
    beneficiaries,
    edges,
    identifiers,
    sources,
    totals,
    declarations,
  ] = await Promise.all([
    getEntityAttributes("entity", id),
    getRecordedOutcomes("entity", id),
    getBeneficiaryStatements("entity", id),
    getEntityRelationships(id),
    getEntityIdentifiers(id),
    getEntitySources(id),
    getCampaignFinancialTotals(id),
    getCampaignDeclarations(id),
  ]);
  const objectives = await getStatedObjectives("entity", [id, ...edges.flatMap(edge => [edge.subject, edge.object])]);
  const labels=await getMechanismLabels(edges.flatMap(e=>[e.subject,e.object]),{},String((await searchParams).data_version ?? ""));
  return (
    <RecordProfile labels={labels}
      graphParams={await searchParams}
      attributes={attributes}
      events={events}
      beneficiaries={beneficiaries}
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

export default publishedPage(Page, routes.campaign);
