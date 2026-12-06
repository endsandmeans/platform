export type { Params } from "../lib/research";
import type { Params } from "../lib/research";
export const routes = {
  races: "/races",
  atlas: "/",
  search: "/search",
  methodology: "/methodology",
  network: "/network",
  fundingTree: (id: string) => "/funding-tree/" + encodeURIComponent(id),
  watchFeed: "/api/v1/watch",
  networkExport: "/api/v1/network",
  entity: (id: string) => "/entity/" + encodeURIComponent(id),
  campaign: (id: string) => "/campaign/" + encodeURIComponent(id),
  evidence: (id: string) => "/evidence/" + encodeURIComponent(id),
  source: (id: string) => "/source/" + encodeURIComponent(id),
  contributorDisclosureGuidance: "https://www.irs.gov/charities-non-profits/public-disclosure-and-availability-of-exempt-organizations-returns-and-applications-contributors-identities-not-subject-to-disclosure",
  repository: "https://github.com/endsandmeans/platform",
} as const;
export const filterFields = [
  "category",
  "place",
  "role",
  "from",
  "to",
] as const;
export const queryFields = [
  "q",
  "order",
  "basis",
  ...filterFields,
  "focus",
  "depth",
  "branches",
  "trail",
  "smaller",
  "traceTo",
  "traceMode",
  "after",
] as const;
export function queryValue(p: Params, key: string) {
  const value = p[key];
  return typeof value === "string"
    ? value
        .trim()
        .slice(0, key === "members" ? 4096 : key === "branches" || key === "trail" ? 512 : 150)
    : "";
}
export function researchLink(
  path: string,
  params: Params,
  changes: Partial<Record<(typeof queryFields)[number], string>>,
) {
  const query = new URLSearchParams();
  for (const key of queryFields) {
    const value = changes[key] ?? queryValue(params, key);
    if (value) query.set(key, value);
  }
  return path + "?" + query.toString();
}

export function networkInspectionLink(params: Params, selection?: string) {
  const base = researchLink(routes.network, params, {});
  return selection
    ? base + "&inspect=" + encodeURIComponent(selection) + "#network-inspector"
    : base + "#network-inspector-select";
}

export const sourceEntryId = (
  kind: "objective" | "event" | "beneficiary" | "attribute",
  ordinal: string,
) => kind + "-entry-" + ordinal;
