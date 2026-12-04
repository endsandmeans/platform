import { rows } from "./client";

export function getFilterOptions(): Promise<
  { key: string; value: string; source_id: string }[]
> {
  return rows<{ key: string; value: string; source_id: string }>(
    `SELECT DISTINCT ON(key,value) key,value,source_id FROM (SELECT 'category' AS key,predicate AS value,source_id FROM api.relationship UNION ALL SELECT 'place',place,r.source_id FROM api.place p JOIN api.relationship r ON r.id=p.assertion_id UNION ALL SELECT 'role',role,r.source_id FROM api.place p JOIN api.relationship r ON r.id=p.assertion_id) v ORDER BY key,value,source_id`,
  );
}
