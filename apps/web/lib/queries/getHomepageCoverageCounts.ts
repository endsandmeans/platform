import { rows } from "./client";
import type { SourcePointer } from "./types";

type CoverageCount = SourcePointer & {
  metric: "entities" | "records" | "claims";
  value: string;
  unreconciled: boolean;
};
// The paginated ledger for each metric is authoritative. The example pointer
// belongs to the same population and is null when it has no published source.
export function getHomepageCoverageCounts(): Promise<CoverageCount[]> {
  return rows<CoverageCount>(`
    SELECT counts.*,EXISTS(SELECT FROM api.coverage WHERE reconciliation_status='unreconciled') unreconciled FROM (
    SELECT 'entities' metric,/* metric:entities */ count(*)::text value,(SELECT e.name_source_id FROM api.entity e
      WHERE EXISTS(SELECT FROM api.entity_source x WHERE x.entity_id=e.id) /* metric:entities */ ORDER BY e.id LIMIT 1) source_id FROM api.entity
    UNION ALL SELECT 'records',/* metric:records */ count(*)::text,(SELECT id FROM api.source /* metric:records */ ORDER BY id LIMIT 1) FROM api.source
    UNION ALL SELECT 'claims',/* metric:claims */ count(*)::text,(SELECT source_id FROM api.relationship /* metric:claims */ ORDER BY id LIMIT 1) FROM api.relationship) counts`);
}
