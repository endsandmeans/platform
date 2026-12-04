import { ResearchPage } from "../../../ui/templates/ResearchPage";
import { routes } from "../../../ui/navigation";
import {
  ResearchSection,
  ResearchLink,
  RecordFields,
  RecordList,
} from "../../../ui/primitives/ResearchContent";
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
    <ResearchPage
      section={"Source record · version " + s.version}
      title={s.publisher}
      description={s.source_key}
    >
      <RecordFields
        entries={[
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
          ...details.map((d) => [d.field, d.value] as const),
        ]}
      />
      {!demo && /^https?:\/\//.test(s.original_url) && (
        <ResearchLink control="open-publisher-file" href={s.original_url}>
          Open original source file
        </ResearchLink>
      )}
      <ResearchSection title="Available versions">
        <RecordList
          control="open-source-version"
          entries={history.map((h) => ({
            id: h.id,
            title: "Version " + h.version,
            href: routes.source(h.id),
          }))}
        />
      </ResearchSection>
    </ResearchPage>
  );
}
