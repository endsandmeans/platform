import catalog from "../../ui/metric-registry.json";
import { rows } from "./client";
import { readWatchIndex } from "./watchIndex";
import { sourceCitation } from "../../ui/citations";
import { getOrganizationComparison } from "./getOrganizationComparison";
import { getMechanismLabels } from "./getMechanismLabels";
import type { FeedPage, FeedAttribute, FeedLabel } from "./getWatchRecords";
import type { SourcePointer } from "./types";
import type { WatchScope } from "../watchScope";

type CashRow = {entity_id:string; fact:string; unit:string; value:string; source_id:string; assertion_id:string};
const cashFacts = new Set(["spending", "receipts", "top_source_share"]);

// These organizations have no peer jurisdiction, committee-only calculation,
// shared participant row or chain badge in this edition. Filtering can only
// change their own cash rows. Keep the complete ledger in PostgreSQL numeric
// arithmetic and return to the canonical query for larger or mixed scopes.
async function scopedCash(
  directory:string, page:FeedPage, scope:WatchScope,
):Promise<FeedPage | null> {
  const organizations = new Map(page.records.flatMap(entry => entry.orgs).map(org => [org.id,org]));
  if (![...organizations.values()].every(org => org.localCash)) return null;
  const index = readWatchIndex(directory);
  const input: Record<string,import("node:sqlite").SQLOutputValue>[] = [];
  const maximumRows = catalog.watch_publication["2"].parameters.maximumScopedCashRows;
  try {
    const select = index.statement("scopedCash");
    const f = scope.filters;
    for (const org of organizations.keys()) {
      const items = select.all({org, category:f.category ?? null, first:f.from ?? null, last:f.to ?? null,
        place:f.place ?? null, role:f.role ?? null, size:maximumRows + 1 - input.length});
      if (items.length + input.length > maximumRows) return null;
      for (const item of items) input.push({...item,org});
    }
  } finally { index.close(); }
  const totals = input.length ? await rows<CashRow>(`
    WITH postings AS MATERIALIZED (
      SELECT * FROM unnest($1::uuid[],$2::uuid[],$3::uuid[],$4::numeric[],$5::int[],$6::text[],$7::uuid[],$8::uuid[])
        AS p(org,payer,payee,amount,known_payer,currency,assertion_id,source_id)
    ), sides AS (
      SELECT org,currency,'spending'::text fact,amount,assertion_id,source_id FROM postings WHERE org=payer
      UNION ALL SELECT org,currency,'receipts',amount,assertion_id,source_id FROM postings WHERE org=payee
    ), source_totals AS (
      SELECT org,currency,payer,/* metric:watch_publication */ sum(amount) subtotal,
        bool_and(amount IS NOT NULL AND amount>=0 AND known_payer=1) complete
      FROM postings WHERE org=payee GROUP BY org,currency,payer
    ), shares AS (
      SELECT org,currency,round(100*/* metric:watch_publication */ max(subtotal)/nullif(/* metric:watch_publication */ sum(subtotal),0),4) amount
      FROM source_totals GROUP BY org,currency HAVING bool_and(complete) AND /* metric:watch_publication */ sum(subtotal)>0
    ), amounts AS (
      SELECT org,currency,fact,/* metric:watch_publication */ sum(amount) amount FROM sides GROUP BY org,currency,fact HAVING bool_and(amount IS NOT NULL)
      UNION ALL SELECT org,currency,'top_source_share',amount FROM shares
    ), pointers AS (
      SELECT DISTINCT ON(org,currency,fact) org,currency,fact,source_id,assertion_id
      FROM sides /* metric:watch_publication */ ORDER BY org,currency,fact,assertion_id
    )
    SELECT a.org AS entity_id,a.fact,a.currency AS unit,a.amount::text AS value,p.source_id,p.assertion_id
    FROM amounts a JOIN pointers p ON p.org=a.org AND p.currency=a.currency AND
      p.fact=CASE a.fact WHEN 'top_source_share' THEN 'receipts' ELSE a.fact END
    /* metric:watch_publication */ ORDER BY a.org,a.fact,a.currency`,["org","payer","payee","amount","known_payer","currency","assertion_id","source_id"].map(key => input.map(item => item[key]))) : [];
  const byOrg = new Map<string,FeedAttribute[]>();
  for (const row of totals) {
    const fields = byOrg.get(row.entity_id) ?? [];
    fields.push({...row, sources:[sourceCitation(row)!.href], jurisdiction:"", population:"0", placement:null, quartiles:null});
    byOrg.set(row.entity_id,fields);
  }
  for (const record of page.records) for (const org of record.orgs) {
    org.attributes = [...org.attributes.filter(row => !cashFacts.has(row.fact)), ...(byOrg.get(org.id) ?? [])];
  }
  return page;
}

export async function getScopedWatchPage(
  directory: string, page: FeedPage, scope: WatchScope, edition: string,
): Promise<FeedPage> {
  if (!Object.keys(scope.filters).length) return page;
  const orgs = new Map(page.records.flatMap(record => record.orgs).map(org => [org.id,org]));
  if (!orgs.size) return page;
  const cash = await scopedCash(directory,page,scope);
  if (cash) return cash;
  const index = readWatchIndex(directory);
  let ids: string[];
  try { ids = index.statement("organizations").all().map(org => String(org.id)); }
  finally { index.close(); }
  const [attributes,labels] = await Promise.all([
    getOrganizationComparison(ids,scope.filters),
    getMechanismLabels(ids,scope.filters,edition),
  ]);
  const db = readWatchIndex(directory);
  try {
    const source = db.statement("sourceEligible");
    const assertion = db.statement("assertionEligible");
    const citations = (pointers: SourcePointer[]) => {
      const facts = pointers.flat();
      if (!facts.length || facts.some(p => !p.source_id || !source.get(p.source_id) ||
        (p.assertion_id && !assertion.get(p.assertion_id)))) return [];
      return [...new Set(facts.map(p => sourceCitation(p)?.href).filter((href): href is string => Boolean(href)))];
    };
    const byOrg = new Map<string,FeedAttribute[]>();
    const badges = new Map<string,FeedLabel[]>();
    const cohortCounts = new Map<string,number>();
    const cohortKey = (kind:string,row:FeedAttribute) => JSON.stringify([kind,row.jurisdiction,row.fact,row.unit]);
    for (const row of attributes) {
      const sources = citations(row.evidence);
      if (sources.length) {
        const group = byOrg.get(row.entity_id) ?? [];
        const field = {...row,sources};
        group.push(field);
        if (row.placement !== null) {
          const key = cohortKey(row.org_class,field);
          cohortCounts.set(key,(cohortCounts.get(key) ?? 0)+1);
        }
        byOrg.set(row.entity_id,group);
      }
    }
    const labelCounts = new Map<FeedLabel["method"],Set<string>>();
    for (const row of labels) {
      const sources = citations(row.evidence);
      if (sources.length) {
        const group = badges.get(row.entity_id) ?? [];
        const members = labelCounts.get(row.method) ?? new Set<string>();
        members.add(row.entity_id);
        labelCounts.set(row.method,members);
        group.push({method:row.method,unit:row.unit,value:row.observed,sources,scopeCount:0});
        badges.set(row.entity_id,group);
      }
    }
    for (const group of badges.values()) for (const label of group) label.scopeCount = labelCounts.get(label.method)!.size;
    for (const entry of page.records) {
      for (const org of entry.orgs) {
        org.attributes = byOrg.get(org.id) ?? [];
        for (const row of org.attributes) {
          if (row.placement !== null && cohortCounts.get(cohortKey(org.kind,row)) !== Number(row.population)) {
            row.placement = null;
            row.quartiles = null;
            row.population = "0";
          }
        }
        org.labels = badges.get(org.id) ?? [];
      }
    }
    return page;
  } finally {
    db.close();
  }
}
