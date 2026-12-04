import { rows } from "./client";
import type { SourcePointer } from "./types";
export function getSourceAttributions(): Promise<
  (SourcePointer & { attribution: string })[]
> {
  return rows(
    `SELECT attribution,min(id::text) source_id FROM api.source GROUP BY attribution ORDER BY attribution`,
  );
}
