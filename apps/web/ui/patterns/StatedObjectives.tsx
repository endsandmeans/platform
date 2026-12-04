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
            order="source_entry_order"
            entries={records.map((record) => ({
              id: record.source_id + ":" + record.objective_ordinal,
              anchor: source
                ? sourceEntryId("objective", record.objective_ordinal)
                : undefined,
              label:
                (source ? record.name + copy.separator : "") + record.locator,
              title: record.statement,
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
