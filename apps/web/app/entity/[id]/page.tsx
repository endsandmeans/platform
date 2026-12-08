import { getWatchSubscriptions } from "../../../lib/queries/getWatchSubscriptions";
import {getMechanismLabels} from "../../../lib/queries/getMechanismLabels";
import { getParticipantDetails } from "../../../lib/queries/getParticipantDetails";
import { comparisonDay } from "../../../ui/sharedView";
import { getOrganizationDisclosure } from "../../../lib/queries/getOrganizationDisclosure";
import { getDisclosureLinks } from "../../../lib/queries/getDisclosureLinks";
import { publishedPage } from "../../../lib/publishedPage";
import { MissingResearchRecord } from "../../../ui/patterns/SuppressionNotice";
import { getOrganizationComparison } from "../../../lib/queries/getOrganizationComparison";
import { getCommitteeReceiptTrace } from "../../../lib/queries/getCommitteeReceiptTrace";
import { getEntityAttributes } from "../../../lib/queries/getEntityAttributes";
import { getRecordedOutcomes } from "../../../lib/queries/getRecordedOutcomes";
import { getBeneficiaryStatements } from "../../../lib/queries/getBeneficiaryStatements";
import { getStatedObjectives } from "../../../lib/queries/getStatedObjectives";
import { notFound, redirect } from "next/navigation";
import { RecordProfile } from "../../../ui/templates/RecordProfile";
import { getEntity } from "../../../lib/queries/getEntity";
import { getCompiledOrganizationOverview } from "../../../lib/queries/getCompiledOrganizationOverview";
import { getEntityIdentifiers } from "../../../lib/queries/getEntityIdentifiers";
import { getEntityTransferTotals } from "../../../lib/queries/getEntityTransferTotals";
import { getEntitySources } from "../../../lib/queries/getEntitySources";
import { getEntityRelationships } from "../../../lib/queries/getEntityRelationships";
import { getSyntheticOrganizationProfileRecords } from "../../../lib/queries/getSyntheticOrganizationProfileRecords";
import { getSyntheticProfileAttributeInputs } from "../../../lib/queries/getSyntheticProfileAttributeInputs";
import { demo } from "../../../lib/dataset";

import { editionLink } from "../../../ui/sharedView";
import { queryValue, type Params } from "../../../ui/navigation";
import { uuid } from "../../../lib/research";
import { routes } from "../../../ui/navigation";
async function Page({
  params,
  searchParams,
}: {
  searchParams: Promise<Params>;
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!uuid(id)) notFound();
  const overview = demo ? await getCompiledOrganizationOverview(id) : undefined;
  const e = overview?.identity ?? (await getEntity(id))[0];
  if (!e) return <MissingResearchRecord kind="entity" id={id} />;
  if (e.kind === "campaign" || e.id !== id) {
    const shared = await searchParams;
    const destination = e.kind === "campaign" ? routes.campaign(e.id) : routes.entity(e.id);
    redirect(editionLink(destination, { version: queryValue(shared, "data_version"), day: queryValue(shared, "as_of") }));
  }
  const records = demo && e.kind === "organization" ? await getSyntheticOrganizationProfileRecords(id) : undefined;
  const liveAttributes = demo && e.kind === "organization" && !overview
    ? await getSyntheticProfileAttributeInputs(id) : undefined;
  const [
    attributes,
    events,
    beneficiaries,
    edges,
    identifiers,
    transferTotals,
  ] = await Promise.all([
    overview?.attributes ?? liveAttributes?.attributes ?? getEntityAttributes("entity", id),
    overview?.events ?? getRecordedOutcomes("entity", id),
    getBeneficiaryStatements("entity", id, overview?.beneficiaries),
    getEntityRelationships(id, records?.edges, records?.transfer_fields, records?.analysis?.diagram),
    overview?.identifiers ?? getEntityIdentifiers(id),
    e.kind === "organization"
      ? (records?.totals ?? getEntityTransferTotals(id))
      : Promise.resolve([]),
  ]);
  const shared = await searchParams;
  const day = comparisonDay(shared);
  const labels=await getMechanismLabels(
    [id,...edges.flatMap(e=>[e.subject,e.object])],{},queryValue(shared,"data_version"),records !== undefined ? "profile" : undefined,
  );
  const history = e.kind === "organization"
    ? await getOrganizationDisclosure(id,day,liveAttributes?.dated_attributes ?? undefined) : [];
  const disclosureLinks = history.length ? await getDisclosureLinks(id) : [];
  const comparison = e.kind === "organization"
    ? await getOrganizationComparison([id],{},records !== undefined,records?.analysis?.comparison)
    : [];
  const participants = comparison.some(row=>row.org_class==="committee") ? await getParticipantDetails([id]) : undefined;
  const receiptTrace = comparison.some(row=>row.org_class==="committee") ? await getCommitteeReceiptTrace([id]) : [];
  const objectives = await getStatedObjectives("entity", [id, ...edges.flatMap(edge => [edge.subject, edge.object])]);
  const typedSources = records ? [...events, ...beneficiaries, ...objectives.filter(objective => objective.entity_id === id)]
    .map(record => record.source_id).filter((source): source is string => Boolean(source)) : undefined;
  const sources = await getEntitySources(id,typedSources,overview?.attachedSourceIds);
  return (
    <RecordProfile subscriptions={e.kind === "organization" ? await getWatchSubscriptions("organization",id,overview?.identity) : []} labels={labels}
      participants={participants} disclosure={{day,version:queryValue(shared,"data_version"),facts:history,links:disclosureLinks}}
      comparison={comparison} receiptTrace={receiptTrace}
      graphParams={await searchParams}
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

export default publishedPage(Page, routes.entity);
