import { date, uuid, type Params } from "./research";
import { filterFields, routes } from "../ui/navigation";

export type WatchScope = {
  kind: "organization" | "race" | "filter";
  id: string;
  filters: Record<string, string>;
  page: number;
};

export function parseWatchScope(query: URLSearchParams): WatchScope | null {
  const keys = [...query.keys()];
  const allowed = new Set<string>(["organization", "race", "page", ...filterFields]);
  if (keys.some(key => !allowed.has(key) || query.getAll(key).length !== 1)) return null;
  const kind = query.has("organization") ? "organization" : query.has("race") ? "race" : "filter";
  if (query.has("organization") && query.has("race")) return null;
  const id = kind === "filter" ? "" : (query.get(kind) ?? "").toLowerCase();
  if (kind !== "filter" && !uuid(id)) return null;
  const filters: Record<string, string> = {};
  for (const field of filterFields) {
    if (!query.has(field)) continue;
    const value = query.get(field)!;
    if (kind !== "filter" || !value || value.length > 150) return null;
    if ((field === "from" || field === "to") && !date(value)) return null;
    if (field === "place" && !uuid(value)) return null;
    filters[field] = field === "place" ? value.toLowerCase() : value;
  }
  if (filters.from && filters.to && filters.from > filters.to) return null;
  const number = query.get("page") ?? "1";
  if (!/^[1-9][0-9]{0,7}$/.test(number)) return null;
  return { kind, id, filters, page: Number(number) };
}

export function feedHref(scope: WatchScope) {
  const query = new URLSearchParams();
  if (scope.kind !== "filter") query.set(scope.kind, scope.id);
  for (const field of filterFields) if (scope.filters[field]) query.set(field, scope.filters[field]);
  if (scope.page > 1) query.set("page", String(scope.page));
  return routes.watchFeed + (query.size ? "?" + query : "");
}

export function filterSubscription(params: Params) {
  const filters: Record<string, string> = {};
  for (const field of filterFields) if (typeof params[field] === "string") filters[field] = params[field];
  return feedHref({ kind: "filter", id: "", filters, page: 1 });
}
