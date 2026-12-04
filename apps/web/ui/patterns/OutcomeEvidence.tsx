import { LastDocumented } from "./LastDocumented";
import { display } from "../format";
import type { RecordedOutcome } from "../../lib/queries/getRecordedOutcomes";
import type { BeneficiaryStatement } from "../../lib/queries/getBeneficiaryStatements";
import { sourceCitation } from "../citations";
import { copy } from "../copy";
import { human } from "../../lib/research";
import { sourceEntryId } from "../navigation";
import {
  RecordList,
  ResearchSection,
  SupportingText,
} from "../primitives/ResearchContent";

export function OfficialEventTimeline({
  events,
  source = false,
}: {
  events: RecordedOutcome[];
  source?: boolean;
}) {
  if (!events.length) return null;
  return (
    <div data-ui="OfficialEventTimeline">
      <ResearchSection title={copy.officialEventTimelineHeading}>
        <SupportingText>{copy.eventTimingLimitation}</SupportingText>
        <RecordList
          order="event_order"
          entries={events.map((event) => {
            const anchor = sourceEntryId("event", event.ordinal);
            return {
              id: event.source_id + ":" + event.ordinal,
              anchor: source ? anchor : undefined,
              label:
                display.period(event.event_period) + copy.separator + human(event.event_type),
              title: event.statement,
              description: event.publisher + copy.separator + event.locator,
              citation: sourceCitation({ ...event, source_anchor: anchor }),
            };
          })}
        />
      </ResearchSection>
    </div>
  );
}

export function BeneficiaryStatements({
  statements,
  source = false,
}: {
  statements: BeneficiaryStatement[];
  source?: boolean;
}) {
  if (!statements.length) return null;
  return (
    <div data-ui="BeneficiaryStatements">
      <ResearchSection title={copy.beneficiaryStatementsHeading}>
        <RecordList
          order="source_entry_order"
          entries={statements.map((record) => {
            const anchor = sourceEntryId("beneficiary", record.ordinal);
            return {
              id: record.source_id + ":" + record.ordinal,
              anchor: source ? anchor : undefined,
              label:
                <>{human(record.predicate) + copy.separator + record.source_kind + copy.separator}<LastDocumented date={record.documentation} citedSourceId={record.source_id} /></>,
              title: record.statement,
              description: record.publisher + copy.separator + record.locator,
              citation: sourceCitation({ ...record, source_anchor: anchor }),
            };
          })}
        />
      </ResearchSection>
    </div>
  );
}
