import { withFocusComparisons } from "../../lib/focusComparisons";
import { WatchSubscriptions } from "../../ui/patterns/WatchSubscriptions";
import {getMechanismLabels} from "../../lib/queries/getMechanismLabels";
import { getParticipantDetails } from "../../lib/queries/getParticipantDetails";
import { OfficialName } from "../../ui/primitives/OfficialName";
import { usesDocumentedEvidence } from "../../lib/discovery";
import { publishedPage } from "../../lib/publishedPage";
import { BoundaryFinancialMetrics } from "../../ui/patterns/BoundaryFinancialMetrics";
import { getNetworkFinancialTotals } from "../../lib/queries/getNetworkFinancialTotals";
import { NetworkPathTrace } from "../../ui/patterns/NetworkPathTrace";
import { networkDrawing } from "../../lib/networkPath";
import { loadNetworkView } from "../../lib/networkView";
import { NetworkBranchNavigation } from "../../ui/patterns/NetworkBranchNavigation";
import { NetworkInspector } from "../../ui/patterns/NetworkInspector";
import { getClaim } from "../../lib/queries/getClaim";
import { copy } from "../../ui/copy";
import { CitedValue } from "../../ui/primitives/Citations";
import { sourceCitation } from "../../ui/citations";
import { getEntity } from "../../lib/queries/getEntity";
import { getFilterOptions } from "../../lib/queries/getFilterOptions";
import { ResearchPage } from "../../ui/templates/ResearchPage";
import { researchLink, routes } from "../../ui/navigation";
import {
  ResearchLink,
  SupportingText,
} from "../../ui/primitives/ResearchContent";
import { NetworkDiscoveryControls } from "../../ui/patterns/NetworkDiscoveryControls";
import { NetworkDepthNavigation } from "../../ui/patterns/NetworkDepthNavigation";
import { diagramLines } from "../../lib/diagramLines";
import { selectionTrail, trailDrawingEdges } from "../../lib/selectionTrail";
import { NetworkTrail } from "../../ui/patterns/NetworkTrail";
import { NetworkExplorer, NetworkEntryQuestions } from "../../ui/patterns/NetworkExplorer";
import { getOrganizationComparison } from "../../lib/queries/getOrganizationComparison";
import { getCommitteeReceiptTrace } from "../../lib/queries/getCommitteeReceiptTrace";
import { getDiagramTransfers } from "../../lib/queries/getDiagramTransfers";
import { getVisibleTransferTotals } from "../../lib/queries/getVisibleTransferTotals";
import { RelationshipGraph } from "../../ui/patterns/RelationshipGraph";
import { RelationshipTable } from "../../ui/patterns/RelationshipTable";
import { RelationshipFilterForm } from "../../ui/patterns/ResearchForms";
import { demo } from "../../lib/dataset";
import { notFound } from "next/navigation";
import { getStatedObjectives } from "../../lib/queries/getStatedObjectives";
import { StatedPurpose } from "../../ui/patterns/StatedObjectives";

import { param, type Params } from "../../lib/research";
async function Network({
  searchParams,
}: {
  searchParams: Promise<Params>;
}) {
  const p = await searchParams;
  const [view, options] = await Promise.all([
    loadNetworkView(p),
    getFilterOptions(),
  ]);
  if (!view) notFound();
  const {
    id,
    entity,
    depth,
    edges: rawEdges,
    open,
    origins,
    limited,
    target,
    mode,
    path: rawPath,
  } = view;
  const edges = await withFocusComparisons(await getDiagramTransfers(rawEdges,p),p);
  const byId = new Map(edges.map(edge => [edge.id, edge]));
  const path = rawPath.map(edge => byId.get(edge.id) ?? edge);
  const members = Array.from(
    new Set([id, ...edges.flatMap((e) => [e.subject, e.object])]),
  ) /* metric:member_order */.sort();
  const [totals, objectives] = await Promise.all([
    getNetworkFinancialTotals(members, p),
    getStatedObjectives("entity", members),
  ]);
  const selected = param(p, "inspect");
  const selectedEdge = edges.find((e) => selected === "claim." + e.id);
  const nodeId = selected.startsWith("entity.") ? selected.slice(7) : "";
  const visibleNode = edges.some(
    (e) => e.subject === nodeId || e.object === nodeId,
  );
  const [claim] = selectedEdge ? await getClaim(selectedEdge.id) : [];
  const [selectedEntity] = visibleNode
    ? nodeId === id
      ? [entity]
      : await getEntity(nodeId)
    : [];

  const trail = selectionTrail(id, selectedEntity?.id ?? selectedEdge?.subject ?? id, edges, param(p, "trail"));
  const drawing = networkDrawing(edges, trailDrawingEdges(edges, trail, path), 16);
  const shown = diagramLines(drawing,p.smaller === "show",selected,path.map(edge => edge.id),trail);
  const drawnNames = [...new Set(shown.edges.flatMap(e => [e.subject, e.object]))];
  const compared = selectedEntity ? [selectedEntity.id] : selectedEdge ? [selectedEdge.subject,selectedEdge.object] : [];
  const labels=await getMechanismLabels([...drawnNames,...compared],p,param(p,"data_version"));
  const participants=await getParticipantDetails(compared,p);
  const attributes = await getOrganizationComparison(compared,p);
  const receiptTrace = await getCommitteeReceiptTrace(attributes.filter(row=>row.fact==="name" && row.org_class==="committee").map(row=>row.entity_id),p);
  const visibleTotals = selectedEntity ? await getVisibleTransferTotals(selectedEntity.id, edges.map(edge => edge.id)) : [];
  const placeLabel = options.find(o => o.key === "place" && o.value === param(p, "place"))?.label ?? undefined;
  return (
    <ResearchPage
      section={copy.networkExplorerHeading}
      title={
        <CitedValue value={<OfficialName entity={entity.id} name={entity.name}/>} citation={sourceCitation(entity)} />
      }
      lead={<StatedPurpose records={objectives} entity={id} />}
      description={copy.networkExplorerDescription}
      summary={
        <BoundaryFinancialMetrics
          headline
          totals={totals}
          params={{ ...p, members: members.join(",") }}
          boundary="network"
        />
      }
    >
      {demo && <WatchSubscriptions filters={p} />}
      <NetworkEntryQuestions params={p} />
      <RelationshipFilterForm
        params={p}
        options={options}
        action={routes.network}
      />
      {usesDocumentedEvidence(p) ? (
        <NetworkDiscoveryControls
          params={p}
          options={options}
          action={routes.network}
        />
      ) : (
        <NetworkDepthNavigation params={p} depth={depth} />
      )}
      <NetworkExplorer
        entity={entity}
        params={p}
        placeLabel={placeLabel}
        openBranches={open}
        trail={<NetworkTrail anchor={entity} params={p} edges={edges} trail={trail} />}
        graph={
          <RelationshipGraph labels={labels}
            anchorLabel={entity.name}
            anchorId={id}
            openBranches={open}
            objectives={objectives}
            edges={drawing}
            selection={selectedEntity?.id}
            trail={trail}
            highlighted={path.map((e) => e.id)}
            networkParams={p}
            placeLabel={placeLabel}
          />
        }
        detail={
          <>
            <NetworkInspector labels={labels}
              params={p}
              edges={edges}
              selected={selected}
              entity={selectedEntity}
              claim={claim}
              diagram={selectedEdge?.diagram}
              participants={participants} compared={compared} attributes={attributes} receiptTrace={receiptTrace}
              drawnNames={drawnNames}
              totals={visibleTotals}
              objectives={objectives}
            />
            <NetworkBranchNavigation
              params={p}
              selected={selected}
              open={open}
              limited={limited}
              expansionPath={
                selectedEntity && origins.has(nodeId)
                  ? [...origins.get(nodeId)!, nodeId]
                  : undefined
              }
            />
            <NetworkPathTrace
              featured={Boolean(target)}
              objectives={objectives}
              params={p}
              focus={id}
              edges={edges}
              target={target}
              mode={mode}
              path={path}
            />
          </>
        }
        list={
          <>
            <SupportingText>{copy.networkExplorerLimits}</SupportingText>
            <RelationshipTable objectives={objectives} params={p} edges={edges} />
          </>
        }
      />
      <BoundaryFinancialMetrics
        totals={totals}
        params={{ ...p, members: members.join(",") }}
        boundary="network"
      />
      {demo && <SupportingText>{copy.personExportLimit}</SupportingText>}
      {demo && entity.kind !== "person" && (
        <ResearchLink
          control="download-network-records"
          download
          href={researchLink(routes.networkExport, p, {})}
        >
          {copy.downloadNetworkRecords}
        </ResearchLink>
      )}
    </ResearchPage>
  );
}

export default publishedPage(Network, routes.network);
