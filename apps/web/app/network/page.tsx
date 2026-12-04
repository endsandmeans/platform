import { copy } from "../../ui/copy";
import { CitedValue } from "../../ui/primitives/Citations";
import { sourceCitation } from "../../ui/citations";
import { getEntity } from "../../lib/queries/getEntity";
import { getNetworkRelationships } from "../../lib/queries/getNetworkRelationships";
import { getFilterOptions } from "../../lib/queries/getFilterOptions";
import { ResearchPage } from "../../ui/templates/ResearchPage";
import { routes } from "../../ui/navigation";
import { SupportingText } from "../../ui/primitives/ResearchContent";
import { NetworkDepthNavigation } from "../../ui/patterns/NetworkDepthNavigation";
import { RelationshipGraph } from "../../ui/patterns/RelationshipGraph";
import { RelationshipTable } from "../../ui/patterns/RelationshipTable";
import { RelationshipFilterForm } from "../../ui/patterns/ResearchForms";
import { notFound } from "next/navigation";

import { param, uuid, type Params } from "../../lib/research";
export default async function Network({
  searchParams,
}: {
  searchParams: Promise<Params>;
}) {
  const p = await searchParams,
    id = param(p, "focus");
  if (!uuid(id)) notFound();
  const depth = Math.max(
    1,
    Math.min(3, Number.parseInt(param(p, "depth")) || 1),
  );
  const [[entity], edges, options] = await Promise.all([
    getEntity(id),
    getNetworkRelationships(p, id, depth),
    getFilterOptions(),
  ]);
  if (!entity) notFound();
  return (
    <ResearchPage
      section={copy.networkExplorerHeading}
      title={
        <CitedValue value={entity.name} citation={sourceCitation(entity)} />
      }
      description={copy.networkExplorerDescription}
    >
      <RelationshipFilterForm
        params={p}
        options={options}
        action={routes.network}
      />
      <NetworkDepthNavigation params={p} depth={depth} />
      <RelationshipGraph edges={edges.slice(0, 16)} />
      <SupportingText>{copy.networkExplorerLimits}</SupportingText>
      <RelationshipTable edges={edges} />
    </ResearchPage>
  );
}
