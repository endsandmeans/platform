import { rows } from "./client";
import type { SourceRecord } from "./types";
export function getSourceVersions(
  publisher: string,
  key: string,
): Promise<SourceRecord[]> {
  return rows<SourceRecord>(
    "SELECT s.*,s.id AS source_id FROM api.source s WHERE publisher=$1 AND source_key=$2 /* metric:version_order */ ORDER BY version DESC",
    [publisher, key],
  );
}
