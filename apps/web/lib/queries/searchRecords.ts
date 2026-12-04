import { rows } from "./client";
import { filterArgs, param, type Params } from "../research";
import { routes } from "../../ui/navigation";
import { filtered, entitySource } from "./fragments";
import type { SourcePointer } from "./types";
type SearchHit = SourcePointer & {
  id: string;
  kind: string;
  title: string;
  href: string;
};
export async function searchRecords(p: Params): Promise<SearchHit[]> {
  const args = filterArgs(p),
    active = args.some(Boolean);
  // strpos treats punctuation including % and _ literally.
  const hits = await rows<{
    id: string;
    source_id: string | null;
    assertion_id: string | null;
    classification: string;
    kind: string;
    title: string;
    destination: "entity" | "campaign" | "evidence" | "source";
  }>(
    `
    WITH selected AS (${filtered}), hits AS (
      SELECT e.id,e.kind,e.name title,CASE WHEN kind='campaign' THEN 'campaign' ELSE 'entity' END destination, ${entitySource} AS source_id,NULL::uuid AS assertion_id,'documented' AS classification
      FROM api.entity e WHERE (NOT $7::bool OR EXISTS(SELECT FROM selected WHERE e.id IN(subject,object)))
      AND (strpos(lower(e.name),lower($6))>0 OR EXISTS(SELECT FROM api.alias a WHERE a.entity_id=e.id AND strpos(lower(a.name),lower($6))>0))
      UNION ALL SELECT id,'relationship',statement,'evidence',source_id,id,classification FROM selected
        WHERE strpos(lower(statement||' '||predicate),lower($6))>0
      UNION ALL SELECT s.id,'source',s.publisher||' · '||s.source_key||' v'||s.version,'source',s.id,NULL::uuid,'documented' FROM api.source s
        WHERE strpos(lower(s.publisher||' '||s.source_key),lower($6))>0
        AND (NOT $7 OR EXISTS(SELECT FROM api.evidence ev JOIN selected r ON r.id=ev.assertion_id WHERE ev.source_id=s.id))
    ) SELECT * FROM hits ORDER BY title,kind,id LIMIT 60`,
    [...args, param(p, "q"), active],
  );
  return hits.map((hit) => ({ ...hit, href: routes[hit.destination](hit.id) }));
}
