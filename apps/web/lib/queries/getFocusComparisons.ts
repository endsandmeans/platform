import { editionValue, fundingEdition } from "../fundingEdition";
import { getFundingEditionTransfers } from "./getFundingEditionTransfers";
import crosswalk from "../../../../governance/ntee-focus-v1.json";
import { focusMethod } from "../focusMethod";
import { demo } from "../dataset";
import { filterArgs, type Edge, type Params } from "../research";
import { getFilterOptions } from "./getFilterOptions";
import { rows } from "./client";
import type { SourcePointer } from "./types";

type Assignment = SourcePointer & { code: string; group: string | null };
export type FocusResult = {
  placeLabel?: string;
  outcome: "same" | "different" | "unknown";
  payer_codes: Assignment[];
  payee_codes: Assignment[];
  different_count: string;
  total_count: string;
  percent: string | null;
};

const readFundingComparisons = editionValue<Map<string, FocusResult>>();

export async function getFocusComparisons(
  ids: string[], params: Params = {}, origin?: string,
  reviewedTransfers?: Pick<Edge, "id" | "subject" | "object">[],
): Promise<Map<string, FocusResult>> {
  if (!demo || !ids.length) return new Map<string, FocusResult>();
  const edition = fundingEdition(params, typeof params.data_version === "string" ? params.data_version : "");
  if (edition && !origin) {
    const population = await getFundingEditionTransfers(edition);
    if (population) {
      const complete = await readFundingComparisons(edition, () => load(population.assertions));
      return new Map(ids.flatMap(id => {
        const row = complete.get(id);
        return row ? [[id, row] as const] : [];
      }));
    }
  }
  return load(ids);

  async function load(targets: string[]) {
    const records = await rows<FocusResult & { assertion_id: string }>(
      `WITH assigned AS MATERIALIZED (
         SELECT a.entity_id, a.value AS code, a.id AS attribute_id, a.source_id,
           CASE WHEN a.value ~ '^[A-Z][0-9][A-Z0-9]$' THEN $6::jsonb->>left(a.value,1) END AS focus
         FROM api.entity_attribute a
         WHERE a.dataset='synthetic' AND a.attribute='registration_detail' AND a.series='ntee_code'
           AND a.is_current AND a.classification='documented'
       ), codes AS MATERIALIZED (
         SELECT entity_id, CASE WHEN /* metric:stated_focus_rate */ count(focus)= /* metric:stated_focus_rate */ count(*)
           AND /* metric:stated_focus_rate */ count(DISTINCT focus)=1 THEN /* metric:stated_focus_rate */ min(focus) END AS focus,
           jsonb_agg(jsonb_build_object('code',code,'group',focus,'attribute_id',attribute_id,'source_id',source_id)
             /* metric:stated_focus_rate */ ORDER BY source_id,attribute_id) AS evidence
         FROM assigned GROUP BY entity_id
       ), population AS NOT MATERIALIZED (
         SELECT t.assertion_id,t.payer,t.payee, CASE WHEN p.focus IS NULL OR r.focus IS NULL THEN 'unknown'
           WHEN p.focus=r.focus THEN 'same' ELSE 'different' END AS outcome
         FROM api.scoped_org_transfers($1,$2,$3,$4,$5) t LEFT JOIN codes p ON p.entity_id=t.payer LEFT JOIN codes r ON r.entity_id=t.payee
       ), selected AS MATERIALIZED (
         SELECT * FROM population WHERE $9::uuid IS NULL AND $10::jsonb IS NULL AND assertion_id=ANY($7::uuid[])
         UNION ALL
         SELECT (r.value->>'id')::uuid,(r.value->>'subject')::uuid,(r.value->>'object')::uuid,
           CASE WHEN p.focus IS NULL OR q.focus IS NULL THEN 'unknown'
                WHEN p.focus=q.focus THEN 'same' ELSE 'different' END
         FROM (SELECT DISTINCT jsonb_array_elements($10::jsonb) AS value) r
         LEFT JOIN codes p ON p.entity_id=(r.value->>'subject')::uuid
         LEFT JOIN codes q ON q.entity_id=(r.value->>'object')::uuid
         WHERE $9 IS NULL
         UNION ALL
         SELECT n.id,$9::uuid,n.id,CASE WHEN p.focus IS NULL OR r.focus IS NULL THEN 'unknown'
           WHEN p.focus=r.focus THEN 'same' ELSE 'different' END
         FROM unnest($7::uuid[]) n(id) LEFT JOIN codes p ON p.entity_id=$9 LEFT JOIN codes r ON r.entity_id=n.id
         WHERE $9 IS NOT NULL
       ), totals AS (
         SELECT /* metric:stated_focus_rate */ count(*) AS n, /* metric:stated_focus_rate */ count(*) FILTER (WHERE outcome='different') AS d FROM population
         WHERE EXISTS (SELECT FROM selected WHERE outcome='different')
       )
       SELECT t.assertion_id,t.outcome,coalesce(p.evidence,'[]') AS payer_codes,coalesce(r.evidence,'[]') AS payee_codes,
         n::text AS total_count,d::text AS different_count,
         CASE WHEN n >= $8::integer THEN round(100.0*d/nullif(n,0),1)::text END AS percent
       FROM selected t CROSS JOIN totals LEFT JOIN codes p ON p.entity_id=t.payer LEFT JOIN codes r ON r.entity_id=t.payee`,
      [...filterArgs(params), crosswalk.majorGroups, targets, focusMethod.minimumCount, origin ?? null,
        reviewedTransfers ? JSON.stringify(reviewedTransfers.map(({id,subject,object}) => ({id,subject,object}))) : null],
      "published_focus_comparisons_v1",
    );
    const place = params.place;
    const placeLabel = place && records.some(row => row.outcome === "different")
      ? (await getFilterOptions()).find(option => option.key === "place" && option.value === place)?.label
      : undefined;
    return new Map(records.map(record => [record.assertion_id, { ...record, placeLabel }]));
  }
}
