import {
  discovery,
  param,
  profile,
  type Params,
  type Entity,
} from "../lib/research";
import { rows, demo } from "../lib/db";
import { EdgeTable, Filters, link } from "./ui";
import Chart from "./chart";
export default async function Home({
  searchParams,
}: {
  searchParams: Promise<Params>;
}) {
  const p = await searchParams;
  const [[edges, campaigns, options, featured], coverage, entities] =
    await Promise.all([
      discovery(p),
      rows<{
        entities: number;
        records: number;
        claims: number;
      }>(`SELECT (SELECT count(*) FROM api.entity) entities,
      (SELECT count(*) FROM api.source) records,(SELECT count(*) FROM api.relationship) claims`),
      rows<Entity>(
        "SELECT id,kind,name FROM api.entity ORDER BY name,id LIMIT 12",
      ),
    ]);
  const counts = new Map<string, number>();
  featured.forEach((edge) =>
    [edge.subject, edge.object].forEach((id) =>
      counts.set(id, (counts.get(id) ?? 0) + 1),
    ),
  );
  const commonNode = [...counts].sort(
    (a, b) => b[1] - a[1] || a[0].localeCompare(b[0]),
  )[0]?.[0];
  const view = coverage[0];
  return (
    <>
      <section className="intro">
        <div>
          <p className="eyebrow">Discovery atlas</p>
          <h1>See how influence works.</h1>
          <p>
            Explore documented relationships and trace each connection to its
            source.
          </p>
        </div>
        <dl className="stats">
          {Object.entries(view).map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      </section>
      <Filters p={p} options={options} />
      <div className="atlas">
        <section>
          <div className="sectionhead">
            <h2>Network explorer</h2>
            {featured.length > 0 && (
              <a href={link("/network", p, { focus: commonNode, after: "" })}>
                Explore network
              </a>
            )}
          </div>
          {featured.length ? (
            <>
              <Chart edges={featured} />
              <p className="meta">
                Centered on the entity with the most matching relationships. Up
                to 12 edges shown.
              </p>
            </>
          ) : (
            <p className="empty">
              No relationships meet these filters. Organization filings can be
              explored below.
            </p>
          )}
        </section>
        <section>
          <h2>Campaigns</h2>
          <p className="meta">
            Ordered by distinct matching relationships touching documented
            members.
          </p>
          <ol className="rank">
            {campaigns.map((c) => (
              <li key={c.id}>
                <a href={profile(c)}>{c.name}</a>
                <span>{c.links} links</span>
              </li>
            ))}
          </ol>
          {!campaigns.length && (
            <p className="empty">No documented campaign memberships match.</p>
          )}
          <a href="/methodology">How results are ordered</a>
        </section>
      </div>
      <section>
        <h2>Relationship register</h2>
        <EdgeTable edges={edges.slice(0, 24)} />
        {edges.length === 25 && (
          <a href={link("/", p, { after: edges[23].id })}>Next relationships</a>
        )}
      </section>
      {!["category", "place", "role", "from", "to"].some((k) =>
        param(p, k),
      ) && (
        <section>
          <h2>Entity directory</h2>
          <p className="meta">
            First 12 published names, alphabetically.{" "}
            {demo
              ? "Synthetic register."
              : "Coverage is limited to imported records."}
          </p>
          <div className="directory">
            {entities.map((e) => (
              <a key={e.id} href={profile(e)}>
                {e.name}
                <small>{e.kind}</small>
              </a>
            ))}
          </div>
          {!entities.length && (
            <p className="empty">No organization records have been imported.</p>
          )}
        </section>
      )}
    </>
  );
}
