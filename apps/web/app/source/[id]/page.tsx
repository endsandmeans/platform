import { notFound } from "next/navigation";
import { rows, demo } from "../../../lib/db";
import { uuid } from "../../../lib/research";
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!uuid(id)) notFound();
  const [s] = await rows("SELECT * FROM api.source WHERE id=$1", [id]);
  if (!s) notFound();
  const history = await rows(
    "SELECT id,version FROM api.source WHERE publisher=$1 AND source_key=$2 ORDER BY version DESC",
    [s.publisher, s.source_key],
  );
  const details = await rows(
    "SELECT field,value FROM api.filing_field WHERE source_id=$1 ORDER BY field",
    [id],
  );
  return (
    <>
      <p className="eyebrow">Source record · version {s.version}</p>
      <h1>{s.publisher}</h1>
      <p className="lead">{s.source_key}</p>
      <dl className="details">
        {[
          ["Source type", s.source_kind],
          ["Retrieved", s.retrieved_at.toISOString()],
          [
            "Publication date",
            s.published_on?.toISOString().slice(0, 10) ?? "Unknown",
          ],
          ["Extraction", s.extraction],
          ["Transformation", s.transformation],
          ["Reuse conditions", s.license],
          ["Checksum (SHA-256)", s.checksum_sha256 ?? "Unavailable"],
          ...details.map((d) => [d.field, d.value]),
        ].map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      {!demo && /^https?:\/\//.test(s.original_url) && (
        <p>
          <a href={s.original_url}>Open original source file</a>
        </p>
      )}
      <h2>Available versions</h2>
      {history.map((h) => (
        <p key={h.id}>
          <a href={"/source/" + h.id}>Version {h.version}</a>
        </p>
      ))}
    </>
  );
}
