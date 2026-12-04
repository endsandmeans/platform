import { ResearchPage } from "../../ui/templates/ResearchPage";
import { routes } from "../../ui/navigation";
import { SupportingText } from "../../ui/primitives/ResearchContent";
import { NetworkDepthNavigation } from "../../ui/patterns/NetworkDepthNavigation";
import { RelationshipGraph } from "../../ui/patterns/RelationshipGraph";
import { RelationshipTable } from "../../ui/patterns/RelationshipTable";
import { RelationshipFilterForm } from "../../ui/patterns/ResearchForms";
import { notFound } from "next/navigation";
import { rows } from "../../lib/db";
import { options as filterOptions } from "../../lib/research";
import {
  filtered,
  filterArgs,
  param,
  uuid,
  edgeSelect,
  type Edge,
  type Entity,
  type Params,
} from "../../lib/research";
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
    rows<Entity>("SELECT * FROM api.entity WHERE id=$1", [id]),
    rows<Edge>(
      `WITH RECURSIVE selected AS MATERIALIZED (${filtered}), walk(node,path,edge,depth) AS (
      SELECT $6::uuid,ARRAY[$6::uuid],NULL::uuid,0
      UNION ALL SELECT step.next,w.path||step.next,step.id,w.depth+1 FROM walk w CROSS JOIN LATERAL (
        SELECT r.id,CASE WHEN r.subject=w.node THEN r.object ELSE r.subject END AS next FROM selected r
        WHERE w.node IN (r.subject,r.object) AND NOT (CASE WHEN r.subject=w.node THEN r.object ELSE r.subject END)=ANY(w.path)
        ORDER BY r.id LIMIT 8
      ) step WHERE w.depth<$7::int
    ) ${edgeSelect} JOIN (SELECT DISTINCT edge FROM walk WHERE edge IS NOT NULL) x ON x.edge=r.id ORDER BY r.id LIMIT 50`,
      [...filterArgs(p), id, depth],
    ),
    filterOptions(),
  ]);
  if (!entity) notFound();
  return (
    <ResearchPage
      section="Network explorer"
      title={entity.name}
      description="Explore incoming and outgoing connections. Line direction follows each recorded claim."
    >
      <RelationshipFilterForm
        params={p}
        options={options}
        action={routes.network}
      />
      <NetworkDepthNavigation params={p} depth={depth} />
      <RelationshipGraph edges={edges.slice(0, 16)} />
      <SupportingText>
        Up to 8 adjacent relationships per step, 50 table rows and 16 graph
        edges. Solid lines indicate funding. Select a line to inspect its
        evidence.
      </SupportingText>
      <RelationshipTable edges={edges} />
    </ResearchPage>
  );
}
