import type { StatedObjective } from "../../lib/queries/getStatedObjectives";
import { sourceCitation } from "../citations";
import { copy } from "../copy";
import { sourceEntryId } from "../navigation";
import {
  RecordList,
  ResearchSection,
  SupportingText,
} from "../primitives/ResearchContent";

export function StatedObjectives({
  records,
  source = false,
}: {
  records: StatedObjective[];
  source?: boolean;
}) {
  if (source && !records.length) return null;
  return (
    <div data-ui="StatedObjectives">
      <ResearchSection
        id="stated-objectives"
        title={copy.statedObjectivesHeading}
      >
        {records.length ? (
          <RecordList
            entries={records.map((record) => ({
              id: record.source_id + ":" + record.objective_ordinal,
              anchor: source
                ? sourceEntryId("objective", record.objective_ordinal)
                : undefined,
              label:
                (source ? record.name + copy.separator : "") + record.locator,
              title:
                record.form === "quotation"
                  ? copy.sourceQuotation(record.quotation!)
                  : record.form === "code"
                    ? copy.publisherCode(record.code!, record.label!)
                    : copy.objectiveNotDisclosed,
              description: record.definition,
              citation: sourceCitation(record),
            }))}
          />
        ) : (
          <SupportingText>{copy.objectiveNotCollected}</SupportingText>
        )}
      </ResearchSection>
    </div>
  );
}
