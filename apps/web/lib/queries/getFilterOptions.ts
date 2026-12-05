import { rows } from "./client";
export type FilterOption = {
  key: string;
  value: string;
  label: string;
  code: string | null;
  code_scheme: string | null;
  reference_url: string | null;
  locator: string | null;
};

export function getFilterOptions(): Promise<FilterOption[]> {
  return rows(`WITH allowed AS MATERIALIZED (SELECT * FROM api.place),
    options AS (
      SELECT 'category' AS key,predicate AS value,predicate AS label,NULL::text code,NULL::text code_scheme,
        NULL::text reference_url,NULL::text locator,NULL::date valid_from FROM (SELECT DISTINCT predicate FROM api.relationship) categories
      UNION ALL SELECT 'place',p.place_id::text,p.place,p.code,p.code_scheme,g.reference_url,g.locator,api.period_start(g.valid_from_period)
        FROM allowed p JOIN api.geographic_reference g ON g.version_id=p.place_version_id AND g.dataset=p.dataset
      UNION ALL SELECT 'role',role,role,NULL,NULL,NULL,NULL,NULL FROM allowed
    ), distinct_options AS (
      SELECT DISTINCT ON (key,value) * FROM options /* metric:filter_order */ ORDER BY key,value,valid_from DESC NULLS LAST,label
    ) SELECT key,value,label,code,code_scheme,reference_url,locator FROM distinct_options /* metric:filter_order */ ORDER BY key,label,value`, [], "research_filter_options");
}
