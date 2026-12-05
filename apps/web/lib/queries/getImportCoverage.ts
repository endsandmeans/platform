import { rows } from "./client";
import type { ImportCoverage } from "./types";
export function getImportCoverage(): Promise<ImportCoverage[]> {
  return rows<ImportCoverage>(
    `SELECT c.*,(SELECT s.id FROM api.source s WHERE s.checksum_sha256=c.archive_sha256 /* metric:import */ ORDER BY s.id LIMIT 1) AS source_id FROM api.coverage c /* metric:import_order */ ORDER BY imported_at DESC`,
  );
}
