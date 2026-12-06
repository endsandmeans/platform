import metrics from "./metric-registry.json";
import { focusMethod } from "../lib/focusMethod";
import {mechanismVersionTag} from "../lib/mechanismMethods";
import { date, uuid, type Params } from "../lib/research";
import { metricVersion } from "../lib/metrics";
import { networkDepth, anchorMetric } from "../lib/discovery";
import { queryFields, filterFields, routes } from "./navigation";

export type Edition = { version: string; day: string };
const ledgerFields = ["metric", "metric_version", "members", "anchor", "campaign", "entity", "direction", "currency", "archive"];

// Each destination declares the inputs it reads. A profile always shows direct
// relationships, including when reached from a filtered network.
function viewScope(path: string, params: Params) {
  if (path === routes.races) return {name:"contests", fields:["state","district","contest","after"],depth:"none"};
  if (path.startsWith(routes.fundingTree("")))
    return { name: "funding-tree", fields: [...filterFields,"after"], depth: String(metrics.funding_tree["1"].parameters.defaultDepth) };
  if (path === routes.network || path === routes.networkExport)
    return { name: "anchor-network", fields: [...queryFields, "inspect"], depth: String(networkDepth(params)) };
  if (path === routes.atlas && params.view !== "research" && params.scope !== "ranked-anchors" &&
      !queryFields.some(field => field === "depth" ? Boolean(params.depth && params.depth !== "none") : Boolean(params[field])))
    return {name:"public-discovery",fields:[],depth:"none"};
  if (path === routes.atlas)
    return { name: "ranked-anchors", fields: queryFields, depth: String(networkDepth(params)) };
  if (path === routes.methodology)
    return { name: params.metric ? "metric-records" : "coverage", fields: [...ledgerFields, "explainer", "explainer_version", ...filterFields, "after"], depth: "none" };
  if (path === routes.search)
    return { name: "search", fields: ["q", ...filterFields, "after", "attribute", "org_class", "jurisdiction", "unit", "page"], depth: "none" };
  if (path.startsWith(routes.entity("")) || path.startsWith(routes.campaign("")))
    return { name: "profile", fields: ["smaller"], depth: "1" };
  return { name: "record", fields: path.startsWith(routes.source("")) ? ["assertion"] : [], depth: "none" };
}

export function sharedViewHref(path: string, params: Params, edition: Edition) {
  const scope = viewScope(path, params);
  const state = { ...params };
  if (scope.name === "ranked-anchors") state.order = anchorMetric(params);
  state.depth = scope.depth;
  if (scope.name === "funding-tree" && (typeof state.after !== "string" || !uuid(state.after))) delete state.after;
  for (const field of ["from", "to"]) {
    const value = state[field];
    state[field] = typeof value === "string" ? date(value.trim()) ?? "" : "";
  }
  const query = new URLSearchParams();
  for (const key of scope.fields) {
    const value = state[key];
    if (typeof value === "string" && value) query.set(key, value);
  }
  query.set("depth", scope.depth);
  for (const key of filterFields) {
    if (!query.has(key)) query.set(key, "");
  }
  query.set("period", query.get("from") || query.get("to") ? "selected" : "all-recorded");
  query.set("scope", scope.name);
  if (scope.name === "public-discovery") {
    query.set("chain_order_version",metricVersion("recent_large_chains"));
    query.set("pattern_order_version",metricVersion("public_pattern_frequency"));
  }
  if (scope.name === "funding-tree") {
    query.set("tree_version",metricVersion("funding_tree"));
    query.set("tree_page_version",metricVersion("funding_tree_page"));
  }
  if (scope.name === "anchor-network") {
    query.set("diagram_version", metricVersion("transfer_diagram"));
    query.set("distribution_scope", "reader-edition-per-original-currency");
  }
  if (["anchor-network","profile","search"].includes(scope.name)) {
    query.set("attribute_version", metricVersion("organization_attributes"));
    query.set("receipt_trace_version", metricVersion("committee_receipt_trace"));
    query.set("attribute_scope", "edition-type-jurisdiction-period-filter-unit");
  }
  query.set("focus_crosswalk_version",focusMethod.crosswalkVersion);
  query.set("focus_rate_scope",focusMethod.scope);
  query.set("label_versions",mechanismVersionTag());
  query.set("data_version", edition.version);
  query.set("as_of", edition.day);
  return path + "?" + query;
}

export function requestParams(query: URLSearchParams): Params {
  const result: Params = Object.create(null);
  for (const key of query.keys()) {
    const values = query.getAll(key);
    result[key] = values.length === 1 ? values[0] : values;
  }
  return result;
}

export function comparisonDay(params: Params) {
  const today = new Date().toISOString().slice(0, 10);
  const day = typeof params.as_of === "string" && date(params.as_of);
  return day && day <= today ? day : today;
}

export function editionLink(href: string, edition: Edition | null) {
  if (!edition || !href.startsWith("/") || href.startsWith("//")) return href;
  const url = new URL(href, "https://edition.invalid");
  if (url.pathname === routes.watchFeed) return href;
  return sharedViewHref(url.pathname, requestParams(url.searchParams), edition) + url.hash;
}

export function matchesSharedView(href: string, params: Params) {
  const expected = new URLSearchParams(href.split("?")[1]);
  return Object.keys(params).length === expected.size &&
    [...expected].every(([key, value]) => params[key] === value);
}
