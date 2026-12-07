import { rows } from "./client";
import type { SourcePointer } from "./types";
export type RecordedOutcome = SourcePointer & {
  ordinal: string;
  locator: string;
  event_period: string;
  event_type: string;
  statement: string;
  publisher: string;
};
export function getRecordedOutcomes(
  scope: "entity" | "source",
  id: string,
): Promise<RecordedOutcome[]> {
  const entity = scope === "entity";
  const where = entity ? "entity_id=$1 AND is_current" : "source_id=$1";
  return rows(
    `SELECT DISTINCT source_id,ordinal::text,locator,event_period,api.period_start(event_period) AS sort_start,event_type,api.entry_statement('official_event',jsonb_build_object('description',description)) AS statement,publisher
    FROM api.recorded_outcome WHERE ${where} /* metric:event_order */ ORDER BY sort_start DESC,source_id,ordinal`,
    [id],
    entity ? "profile_recorded_outcomes" : "filing_recorded_outcomes",
  );
}
