import type { Documentation, SourcePointer } from "./queries/types";
import { queryValue as param, routes } from "../ui/navigation";
export { param };

export type Params = Record<string, string | string[] | undefined>;
export const uuid = (v: string) =>
  /^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(v);
export function date(v: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v) || v.startsWith("0000")) return null;
  const parsed = new Date(v + "T00:00:00Z");
  return Number.isFinite(+parsed) && parsed.toISOString().startsWith(v)
    ? v
    : null;
}
export type Entity = SourcePointer & { id: string; name: string; kind: string; type_evidence: SourcePointer };
export type Edge = SourcePointer & {
  focusComparison?: import("./queries/getFocusComparisons").FocusResult;
  diagram?: import("./queries/getDiagramTransfers").TransferMark;
  documentation: Documentation;
  id: string;
  subject: string;
  object: string;
  src: string;
  src_source_id?: string;
  src_classification?: string;
  dst_classification?: string;
  src_attribute_id?: string;
  dst_source_id?: string;
  dst_attribute_id?: string;
  dst: string;
  predicate: string;
  classification: string;
  challenged: boolean;
  amount: string | null;
  currency: string | null;
  filter_start_period?: string | null;
};
export function profileDiagramScope(edges: readonly Pick<Edge, "subject" | "currency">[]) {
  const payers = new Set<string>();
  const currencies = new Set<string>();
  for (const { subject, currency } of edges) {
    if (!currency) continue;
    payers.add(subject);
    currencies.add(currency);
  }
  return { payers: [...payers], currencies: [...currencies] };
}
export const human = (s: string) => s.replaceAll("_", " ");
export const profile = (e: Entity) =>
  e.kind === "campaign" ? routes.campaign(e.id) : routes.entity(e.id);
export function filterArgs(p: Params) {
  return [
    param(p, "category") || null,
    date(param(p, "from")),
    date(param(p, "to")),
    param(p, "place") || null,
    param(p, "role") || null,
  ];
}
