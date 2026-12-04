import { rows } from "./client";
import type { SourcePointer } from "./types";
import { entitySource } from "./fragments";

type CoverageCount = SourcePointer & {
  metric: "entities" | "records" | "claims";
  value: string;
};
// The paginated ledger for each metric is authoritative. The example pointer
// belongs to the same population and is null when it has no published source.
export function getHomepageCoverageCounts(): Promise<CoverageCount[]> {
  return rows<CoverageCount>(`
    SELECT 'entities' metric,count(*)::text value,(SELECT ${entitySource} FROM api.entity e
      WHERE EXISTS(SELECT FROM api.entity_source x WHERE x.entity_id=e.id) ORDER BY e.id LIMIT 1) source_id FROM api.entity
    UNION ALL SELECT 'records',count(*)::text,(SELECT id FROM api.source ORDER BY id LIMIT 1) FROM api.source
    UNION ALL SELECT 'claims',count(*)::text,(SELECT source_id FROM api.relationship ORDER BY id LIMIT 1) FROM api.relationship`);
}
