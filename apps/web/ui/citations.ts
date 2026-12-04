import {
  routes,
  sourceEntryId,
  filterFields,
  queryValue,
  type Params,
} from "./navigation";
import type { SourcePointer } from "../lib/queries/types";
export type Citation =
  | { kind: "source"; sourceId: string; href: string; classification: string }
  | { kind: "calculation"; href: string; partial: boolean; version: "1" };
export function sourceCitation(row: SourcePointer): Citation | null {
  if (!row.source_id) return null;
  const anchor =
    row.source_anchor ??
    (row.attribute_id ? sourceEntryId("attribute", row.attribute_id) : null) ??
    (row.objective_ordinal
      ? sourceEntryId("objective", row.objective_ordinal)
      : null);
  return {
    kind: "source",
    sourceId: row.source_id,
    classification: row.classification ?? "documented",
    href:
      routes.source(row.source_id) +
      (row.assertion_id
        ? "?assertion=" + encodeURIComponent(row.assertion_id)
        : "") +
      (anchor ? "#" + anchor : ""),
  };
}
export function calculationCitation(
  metric: string,
  p: Params = {},
  partial = true,
): Citation {
  const query = new URLSearchParams({ metric });
  for (const key of [
    "archive",
    "members",
    "anchor",
    "campaign",
    "entity",
    "direction",
    "currency",
    ...filterFields,
  ]) {
    const value = queryValue(p, key);
    if (value) query.set(key, value);
  }
  return {
    kind: "calculation",
    href: routes.methodology + "?" + query,
    version: "1",
    partial,
  };
}
export function displayedRecordsCitation(
  anchor: string,
  partial: boolean,
): Citation {
  return { kind: "calculation", href: "#" + anchor, partial, version: "1" };
}

// Keep every assertion locator when several values share a document version.
export function sharedSourceCitation(
  citations: ReadonlyArray<Citation | null | undefined>,
): Citation | null {
  const first = citations[0];
  if (citations.length < 2 || first?.kind !== "source") return null;
  const assertions = new Set<string>();
  const classes = new Set<string>();
  for (const citation of citations) {
    if (citation?.kind !== "source" || citation.sourceId !== first.sourceId)
      return null;
    if (citation.href.includes("#") || first.href.includes("#")) return null;
    classes.add(citation.classification);
    const search = citation.href.split("?")[1];
    const assertion = new URLSearchParams(search).get("assertion");
    if (assertion) assertions.add(assertion);
  }
  const query = assertions.size
    ? "?" + new URLSearchParams({ assertion: [...assertions].join(",") })
    : "";
  return {
    ...first,
    classification: [...classes].join(" / "),
    href: routes.source(first.sourceId) + query,
  };
}
