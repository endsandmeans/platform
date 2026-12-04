import type { EntityAttribute } from "../../lib/queries/getEntityAttributes";
import { sourceCitation } from "../citations";
import { copy } from "../copy";
import { human } from "../../lib/research";
import { sourceEntryId } from "../navigation";
import { RecordList, ResearchSection } from "../primitives/ResearchContent";

export function EntityAttributes({
  attributes,
  source = false,
}: {
  attributes: EntityAttribute[];
  source?: boolean;
}) {
  if (!attributes.length) return null;
  return (
    <section data-ui="EntityAttributes">
      <ResearchSection
        title={
          source ? copy.sourceAttributeHeading : copy.entityAttributeHeading
        }
      >
        <RecordList
          order="attribute_order"
          entries={attributes.map((a) => ({
            id: a.attribute_id,
            anchor: source
              ? sourceEntryId("attribute", a.attribute_id)
              : undefined,
            label: copy.attributeRevision(
              human(a.attribute),
              a.series,
              a.revision,
              a.is_current,
            ),
            title: a.statement,
            description: a.locator,
            citation: sourceCitation(a),
          }))}
        />
      </ResearchSection>
    </section>
  );
}
