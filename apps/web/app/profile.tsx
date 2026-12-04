import { notFound, redirect } from "next/navigation";
import { rows } from "../lib/db";
import {
  edgeSelect,
  human,
  uuid,
  type Edge,
  type Entity,
} from "../lib/research";
import { EdgeTable } from "./ui";
import Chart from "./chart";
type Total = {
  currency: string;
  gross_known: string | null;
  external_known: string | null;
  internal_known: string | null;
  outgoing_known: string | null;
  unknown_amounts: string;
};
export async function Profile({
  id,
  campaign,
}: {
  id: string;
  campaign: boolean;
}) {
  if (!uuid(id)) notFound();
  const [e] = await rows<Entity>("SELECT * FROM api.entity WHERE id=$1", [id]);
  if (!e || (campaign && e.kind !== "campaign")) notFound();
  if (!campaign && e.kind === "campaign") redirect("/campaign/" + id);
  const [edges, sources, totals] = await Promise.all([
    rows<Edge>(
      edgeSelect + " WHERE r.subject=$1 OR r.object=$1 ORDER BY r.id LIMIT 50",
      [id],
    ),
    rows<{ id: string; publisher: string; source_key: string }>(
      `SELECT s.* FROM api.entity_source x JOIN api.source s ON s.id=x.source_id
      WHERE x.entity_id=$1 ORDER BY s.publisher,s.source_key,s.version DESC LIMIT 50`,
      [id],
    ),
    campaign
      ? rows<Total>("SELECT * FROM api.campaign_totals($1)", [id])
      : Promise.resolve([]),
  ]);
  return (
    <>
      <p className="eyebrow">{human(e.kind)} profile</p>
      <h1>{e.name}</h1>
      {campaign && (
        <section>
          <h2>Documented financial flows</h2>
          <p className="meta">
            Current documented membership · all recorded dates · original
            currencies. Each subtotal includes known amounts only.
          </p>
          {totals.map((t) => (
            <div className="financial" key={t.currency}>
              <h3>{t.currency}</h3>
              <dl>
                {[
                  ["Gross transfers", t.gross_known],
                  ["Incoming external funding", t.external_known],
                  ["Internal transfers", t.internal_known],
                  ["Leaving the campaign", t.outgoing_known],
                  ["Records with unknown amounts", t.unknown_amounts],
                ].map(([k, v]) => (
                  <div key={k}>
                    <dt>{k}</dt>
                    <dd>{v ?? "No known amount"}</dd>
                  </div>
                ))}
              </dl>
            </div>
          ))}
          {!totals.length && (
            <p>No published transactions cross or fall within this boundary.</p>
          )}
        </section>
      )}
      <section>
        <div className="sectionhead">
          <h2>Connected records</h2>
          {edges.length > 0 && (
            <a href={"/network?focus=" + id}>Explore connections</a>
          )}
        </div>
        <Chart edges={edges.slice(0, 12)} />
        <EdgeTable edges={edges} />
      </section>
      <section>
        <h2>Source records</h2>
        {sources.length ? (
          <ul className="results">
            {sources.map((s) => (
              <li key={s.id}>
                <a href={"/source/" + s.id}>
                  {s.publisher} · {s.source_key}
                </a>
              </li>
            ))}
          </ul>
        ) : (
          <p className="meta">
            Individual relationship citations are available through the evidence
            links above.
          </p>
        )}
      </section>
    </>
  );
}
