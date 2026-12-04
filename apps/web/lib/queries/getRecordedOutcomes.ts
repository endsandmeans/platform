import { rows } from "./client";
import type { SourcePointer } from "./types";
export type RecordedOutcome = SourcePointer & {
  ordinal: string;
  locator: string;
  occurred_on: string;
  event_type: string;
  description: string;
  publisher: string;
};
export function getRecordedOutcomes(
  scope: "entity" | "source",
  id: string,
): Promise<RecordedOutcome[]> {
  const where =
    scope === "entity" ? "entity_id=$1 AND is_current" : "source_id=$1";
  return rows(
    `SELECT DISTINCT source_id,ordinal::text,locator,occurred_on::text,event_type,description,publisher
    FROM api.recorded_outcome WHERE ${where} ORDER BY occurred_on DESC,source_id,ordinal`,
    [id],
  );
}
