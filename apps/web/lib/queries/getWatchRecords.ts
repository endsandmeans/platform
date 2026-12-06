import { readWatchIndex } from "./watchIndex";
import catalog from "../../ui/metric-registry.json";
import { copy } from "../../ui/copy";
import type { WatchScope } from "../watchScope";
import type { MechanismId } from "../mechanismMethods";
import type { AttributeValue } from "./getOrganizationComparison";

export type FeedAttribute = Pick<AttributeValue, "fact" | "unit" | "value" | "population" | "placement" | "quartiles" | "jurisdiction"> & {sources: string[]};
export type FeedLabel = {method: MechanismId; value: string; unit: string; scopeCount: number; sources: string[]};
export type FeedOrg = {id: string; name: string; kind: string; localCash: boolean; attributes: FeedAttribute[]; labels: FeedLabel[]};
export type FeedRecord = {id: number; record: string; source: string; kind: string; title: string; locator: string; updated: string; filing_clock: string | null; release_clock: string | null; attribution: string; terms: string; orgs: FeedOrg[]};
export type FeedPage = {title: string; records: FeedRecord[]; more: boolean};
const size = catalog.watch_publication["2"].parameters.pageSize;

export function getWatchRecords(directory: string, scope: WatchScope): FeedPage | null {
  const db = readWatchIndex(directory);
  try {
    const { statement } = db;
    let title: string = copy.watch.title;
    const skip = (scope.page - 1) * size;
    let selected;
    if (scope.kind === "filter") {
      const f = scope.filters;
      for (const [value,key] of [[f.category,"categoryExists"],[f.place,"placeExists"],[f.role,"roleExists"]] as const) {
        if (value && !statement(key).get(value)) return null;
      }
      selected = statement("filterEntries").all({
        category: f.category ?? null, first: f.from ?? null, last: f.to ?? null,
        place: f.place ?? null, role: f.role ?? null, size: size + 1, skip,
      });
    } else {
      const org = scope.kind === "organization";
      const subject = statement(org ? "organizationName" : "raceName").get(scope.id);
      if (!subject) return null;
      title = String(subject.name);
      selected = statement(org ? "organizationEntries" : "raceEntries").all(scope.id, size + 1, skip);
    }
    const members = statement("entryOrganizations");
    const records = selected.slice(0,size).map(row => ({
      ...row,
      orgs: members.all(row.id).map(o => ({
        id: String(o.id), name: String(o.name), kind: String(o.kind), localCash: o.local_cash === 1,
        attributes: JSON.parse(String(o.attributes)), labels: JSON.parse(String(o.labels)),
      })),
    })) as FeedRecord[];
    return { title, records, more: selected.length > size };
  } finally {
    db.close();
  }
}
