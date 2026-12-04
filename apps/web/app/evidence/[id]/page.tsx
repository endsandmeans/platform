import { ResearchPage } from "../../../ui/templates/ResearchPage";
import { routes } from "../../../ui/navigation";
import {
  ResearchSection,
  ResearchLink,
  RecordFields,
  RecordList,
} from "../../../ui/primitives/ResearchContent";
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
    <ResearchPage
      section={"Relationship evidence · revision " + claim.revision}
      title={claim.statement}
      description={
        <>
          <ResearchLink
            control="open-claim-subject"
            href={routes.entity(claim.subject)}
          >
            {claim.src}
          </ResearchLink>{" "}
          · {human(claim.predicate)} ·{" "}
          <ResearchLink
            control="open-claim-object"
            href={routes.entity(claim.object)}
          >
            {claim.dst}
          </ResearchLink>
        </>
      }
    >
      <RecordFields
        entries={[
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
        ]}
      />
      <ResearchSection title="Supporting and challenging records">
        <RecordList
          control="open-cited-source"
          entries={citations.map((c) => ({
            id: c.id + c.stance,
            href: routes.source(c.id),
            label: c.stance + " · " + c.locator,
            title:
              c.publisher + " · " + c.source_key + " · version " + c.version,
          }))}
        />
      </ResearchSection>
    </ResearchPage>
  );
}
