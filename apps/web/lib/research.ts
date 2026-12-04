import { rows } from "./db";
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
export type Entity = { id: string; name: string; kind: string };
export type Edge = {
  id: string;
  subject: string;
  object: string;
  src: string;
  dst: string;
  predicate: string;
  classification: string;
  challenged: boolean;
  amount: string | null;
  currency: string | null;
};
export const edgeSelect = `SELECT r.id,r.subject,r.object,a.name src,b.name dst,r.predicate,
  r.classification,r.challenged,t.amount::text,t.currency FROM api.relationship r
  JOIN api.entity a ON a.id=r.subject JOIN api.entity b ON b.id=r.object
  LEFT JOIN api.transfer t ON t.assertion_id=r.id`;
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
// Shared parameters for discovery, search, graph and table. No interpolated user SQL.
export const filtered = `SELECT r.* FROM api.relationship r WHERE
  ($1::text IS NULL OR r.predicate=$1)
  AND ($2::date IS NULL OR coalesce(r.effective_to,r.effective_from) >= $2)
  AND ($3::date IS NULL OR r.effective_from <= $3)
  AND ($2::date IS NULL OR $3::date IS NULL OR $2 <= $3)
  AND (($4::text IS NULL AND $5::text IS NULL) OR EXISTS
   (SELECT FROM api.place p WHERE p.assertion_id=r.id AND ($4 IS NULL OR p.place=$4)
   AND ($5 IS NULL OR p.role=$5)))`;
export function options() {
  return rows<{
    key: string;
    value: string;
  }>(`SELECT DISTINCT 'category' key,predicate value FROM api.relationship
    UNION SELECT DISTINCT 'place',place FROM api.place UNION SELECT DISTINCT 'role',role FROM api.place ORDER BY 1,2`);
}
export function discovery(p: Params) {
  const args = filterArgs(p);
  const cursor = param(p, "after");
  return Promise.all([
    rows<Edge>(
      `WITH selected AS (${filtered}) ${edgeSelect}
      JOIN selected s ON s.id=r.id WHERE ($6::uuid IS NULL OR r.id>$6)
      ORDER BY r.id LIMIT 25`,
      [...args, uuid(cursor) ? cursor : null],
    ),
    rows<Entity & { links: number }>(
      `WITH selected AS (${filtered}), members AS (
      SELECT object AS campaign,subject FROM api.relationship WHERE predicate='member_of'
      AND classification='documented' AND NOT challenged)
      SELECT e.id,e.name,e.kind,count(DISTINCT s.id)::int links
      FROM api.entity e JOIN members m ON m.campaign=e.id
      JOIN selected s ON s.subject=m.subject OR s.object=m.subject
      GROUP BY e.id,e.name,e.kind ORDER BY links DESC,e.name,e.id LIMIT 8`,
      args,
    ),
    options(),
    rows<Edge>(
      `WITH selected AS MATERIALIZED (${filtered}), endpoints AS (
      SELECT subject AS node,id FROM selected UNION SELECT object,id FROM selected
    ), focus AS (SELECT node FROM endpoints GROUP BY node ORDER BY count(*) DESC,node LIMIT 1)
    ${edgeSelect} JOIN selected s ON s.id=r.id JOIN focus f ON f.node IN (r.subject,r.object)
    ORDER BY r.id LIMIT 12`,
      args,
    ),
  ]);
}
export async function search(p: Params) {
  const args = filterArgs(p),
    active = args.some(Boolean);
  // strpos treats punctuation including % and _ literally.
  const hits = await rows<{
    id: string;
    kind: string;
    title: string;
    destination: "entity" | "campaign" | "evidence" | "source";
  }>(
    `
    WITH selected AS (${filtered}), hits AS (
      SELECT e.id,e.kind,e.name title,CASE WHEN kind='campaign' THEN 'campaign' ELSE 'entity' END destination
      FROM api.entity e WHERE (NOT $7::bool OR EXISTS(SELECT FROM selected WHERE e.id IN(subject,object)))
      AND (strpos(lower(e.name),lower($6))>0 OR EXISTS(SELECT FROM api.alias a WHERE a.entity_id=e.id AND strpos(lower(a.name),lower($6))>0))
      UNION ALL SELECT id,'relationship',statement,'evidence' FROM selected
        WHERE strpos(lower(statement||' '||predicate),lower($6))>0
      UNION ALL SELECT s.id,'source',s.publisher||' · '||s.source_key||' v'||s.version,'source' FROM api.source s
        WHERE strpos(lower(s.publisher||' '||s.source_key),lower($6))>0
        AND (NOT $7 OR EXISTS(SELECT FROM api.evidence ev JOIN selected r ON r.id=ev.assertion_id WHERE ev.source_id=s.id))
    ) SELECT * FROM hits ORDER BY title,kind,id LIMIT 60`,
    [...args, param(p, "q"), active],
  );
  return hits.map((hit) => ({ ...hit, href: routes[hit.destination](hit.id) }));
}
