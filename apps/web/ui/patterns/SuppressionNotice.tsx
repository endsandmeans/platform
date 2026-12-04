import { notFound } from "next/navigation";
import { getSuppressionNotice } from "../../lib/queries/getSuppressionNotice";
import { copy } from "../copy";
import { SupportingText } from "../primitives/ResearchContent";
import { StatusPage } from "../templates/StatusPage";

export async function MissingResearchRecord({
  kind,
  id,
}: {
  kind: "assertion" | "entity" | "source";
  id: string;
}) {
  if (await getSuppressionNotice(kind, id))
    return (
      <section data-ui="MissingResearchRecord">
        <StatusPage suppressed />
      </section>
    );
  notFound();
}

export async function AttributeSuppressionNotice({
  kind,
  id,
}: {
  kind: "entity" | "source";
  id: string;
}) {
  if (!(await getSuppressionNotice(kind, id, true))) return null;
  return (
    <section data-ui="AttributeSuppressionNotice">
      <SupportingText>{copy.attributeSuppressionNotice}</SupportingText>
    </section>
  );
}
