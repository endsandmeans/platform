import { notFound, redirect } from "next/navigation";
import { RecordProfile } from "../../../ui/templates/RecordProfile";
import { getEntity } from "../../../lib/queries/getEntity";
import { getEntitySources } from "../../../lib/queries/getEntitySources";
import { getEntityRelationships } from "../../../lib/queries/getEntityRelationships";

import { uuid } from "../../../lib/research";
import { routes } from "../../../ui/navigation";
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!uuid(id)) notFound();
  const [e] = await getEntity(id);
  if (!e) notFound();
  if (e.kind === "campaign") redirect(routes.campaign(id));
  const [edges, sources] = await Promise.all([
    getEntityRelationships(id),
    getEntitySources(id),
  ]);
  return <RecordProfile e={e} edges={edges} sources={sources} totals={[]} />;
}
