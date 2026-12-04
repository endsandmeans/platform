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
import Chart from "../chart";
import { EdgeTable, Filters, link } from "../ui";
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
    <>
      <p className="eyebrow">Network explorer</p>
      <h1>{entity.name}</h1>
      <p>
        Explore incoming and outgoing connections. Line direction follows each
        recorded claim.
      </p>
      <Filters action="/network" p={p} options={options} />
      <nav className="depth" aria-label="Degrees of separation">
        {[1, 2, 3].map((d) => (
          <a
            aria-current={depth === d ? "page" : undefined}
            key={d}
            href={link("/network", p, { depth: String(d) })}
          >
            {d} {d === 1 ? "degree" : "degrees"}
          </a>
        ))}
      </nav>
      <Chart edges={edges.slice(0, 16)} />
      <p className="meta">
        Up to 8 adjacent relationships per step, 50 table rows and 16 graph
        edges. Solid lines indicate funding. Select a line to inspect its
        evidence.
      </p>
      <EdgeTable edges={edges} />
    </>
  );
}
