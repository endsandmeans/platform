import { notFound } from "next/navigation";
import { rows } from "../../../lib/db";
import { uuid, human } from "../../../lib/research";
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!uuid(id)) notFound();
  const [claim] = await rows(
    `SELECT r.*,s.name src,o.name dst FROM api.relationship r
    JOIN api.entity s ON s.id=r.subject JOIN api.entity o ON o.id=r.object WHERE r.id=$1`,
    [id],
  );
  if (!claim) notFound();
  const citations = await rows(
    `SELECT e.stance,e.locator,s.* FROM api.evidence e
    JOIN api.source s ON s.id=e.source_id WHERE e.assertion_id=$1 ORDER BY e.stance,s.id`,
    [id],
  );
  return (
    <>
      <p className="eyebrow">
        Relationship evidence · revision {claim.revision}
      </p>
      <h1>{claim.statement}</h1>
      <p>
        <a href={"/entity/" + claim.subject}>{claim.src}</a> ·{" "}
        {human(claim.predicate)} ·{" "}
        <a href={"/entity/" + claim.object}>{claim.dst}</a>
      </p>
      <dl className="details">
        {[
          ["Evidence class", claim.classification],
          [
            "Challenge",
            claim.challenged ? "Published challenge" : "No published challenge",
          ],
          ["Attributed to", claim.attribution],
          [
            "Effective from",
            claim.effective_from?.toISOString().slice(0, 10) ?? "Unknown",
          ],
          ["Methodology version", claim.methodology],
          ["Limitations", claim.limitations],
        ].map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      <h2>Supporting and challenging records</h2>
      <ul className="results">
        {citations.map((c) => (
          <li key={c.id + c.stance}>
            <small>
              {c.stance} · {c.locator}
            </small>
            <a href={"/source/" + c.id}>
              {c.publisher} · {c.source_key} · version {c.version}
            </a>
          </li>
        ))}
      </ul>
    </>
  );
}
