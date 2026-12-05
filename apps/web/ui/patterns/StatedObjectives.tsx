import type { NamedEntity } from "../../lib/queries/types";
import type { StatedObjective } from "../../lib/queries/getStatedObjectives";
import { sourceCitation } from "../citations";
import { copy } from "../copy";
import { sourceEntryId } from "../navigation";
import { CitedValue } from "../primitives/Citations";
import { slot } from "../appearance";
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

// One entity's first stated objective, quoted or coded as the source records it, with its citation.
export function StatedPurpose({
  records,
  entity,
}: {
  records: StatedObjective[];
  entity: string;
}) {
  const own = records.filter((record) => record.entity_id === entity);
  return (
    <span data-ui="StatedPurpose" {...slot("statedPurpose")}>
      <span {...slot("statedPurposeLabel")}>{copy.statedObjectiveLabel}</span>
      {own.length ? (
        <CitedValue value={own[0].statement} citation={sourceCitation(own[0])} />
      ) : (
        <span {...slot("statedPurposeEmpty")}>{copy.objectiveNotCollected}</span>
      )}
      {own.length > 1 && (
        <span {...slot("statedPurposeMore")}>
          {copy.moreStatedObjectives(own.length - 1)}
        </span>
      )}
    </span>
  );
}

// An entity result already supplies its name. Relationship records need a name
// beside each objective to keep the two participants distinguishable.
export function EntityPurposes({ entities, records, showNames = true }: {
  entities?: NamedEntity[] | null;
  records: StatedObjective[];
  showNames?: boolean;
}) {
  if (!entities?.length) return null;
  const unique = new Map(entities.map(e => [e.id, e]));
  return (
    <span data-ui="EntityPurposes" {...slot("entityPurposes")}>
      {[...unique.values()].map(e => (
        <span key={e.id}>
          {showNames && <CitedValue value={<strong>{e.name}</strong>} citation={sourceCitation(e)} />}
          <StatedPurpose entity={e.id} records={records} />
        </span>
      ))}
    </span>
  );
}
