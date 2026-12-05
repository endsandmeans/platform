import { rows } from "./client";
import { filterArgs, param, type Params } from "../research";
import { routes } from "../../ui/navigation";
import { recordEntities, currentNameEvidence, currentTypeEvidence, filtered, relationshipFilter } from "./fragments";
import type { Documentation, NamedEntity, SourcePointer } from "./types";

type SearchRow = SourcePointer & {
  entities: NamedEntity[] | null;
  id: string;
  kind: string;
  title: string;
  title_evidence: SourcePointer | null;
  type_evidence: SourcePointer | null;
  title_parts: import("../../ui/format").DisplayPart[] | null;
  historical_name: string | null;
  documentation: Documentation | null;
  matched_field: string | null;
  matched_value: string | null;
  destination: "entity" | "campaign" | "evidence" | "source";
};
type SearchPage = {
  hits: (SearchRow & { href: string })[];
  next: string | null;
};
const pageSize = 60;

export async function searchRecords(p: Params): Promise<SearchPage> {
  const args = filterArgs(p);
  const query = param(p, "q");
  const identifier = /^\d{2}-\d{7}$/.test(query)
    ? query.replace("-", "")
    : query.toUpperCase();
  // The cursor is resolved inside this reader's filtered results. Titles may
  // repeat or exceed URL parameter limits, so only the destination and ID travel.
  const hits = await rows<SearchRow>(
    `WITH selected AS NOT MATERIALIZED (${filtered}),
    identity_matches AS MATERIALIZED (
      SELECT entity_id,namespace,identifier,source_id FROM api.entity_identifier
      WHERE $9 <> '' AND identifier=$9
    ), filing_matches AS MATERIALIZED (
      SELECT DISTINCT ON (source_id) source_id,field,value FROM api.filing_field
      WHERE $6 <> '' AND field IN ('FILE_NUM','TRAN_ID','SCHEDULE_B_SUB_ID','SUB_ID','OBJECT_ID','IMAGE_NUM')
        AND lower(value)=lower($6) /* metric:search_order */ ORDER BY source_id,field
    ), historical_names AS MATERIALIZED (
      SELECT DISTINCT ON (a.entity_id) a.entity_id,a.value,a.source_id,a.id,a.classification FROM api.entity_attribute a
      WHERE $6<>'' AND a.attribute='name' AND NOT a.is_current AND strpos(lower(a.value),lower($6))>0
      /* metric:search_order */ ORDER BY a.entity_id,a.revision DESC,a.id
    ), objective_matches AS MATERIALIZED (
      SELECT DISTINCT ON(entity_id) entity_id,source_id,ordinal::text AS objective_ordinal,
        coalesce(quotation,code||' · '||label||' · '||definition) AS words
      FROM api.stated_objective WHERE $6<>'' AND form IN ('quotation','code')
        AND strpos(lower(coalesce(quotation,code||' · '||label||' · '||definition)),lower($6))>0
      /* metric:search_order */ ORDER BY entity_id,source_id,ordinal
    ), hits AS (
      SELECT e.id,e.kind,e.name title,NULL::jsonb title_parts,CASE WHEN e.kind='campaign' THEN 'campaign' ELSE 'entity' END destination,
        coalesce(i.source_id,o.source_id,h.source_id,e.name_source_id) AS source_id,NULL::uuid AS assertion_id,CASE WHEN i.entity_id IS NOT NULL OR o.entity_id IS NOT NULL THEN 'documented' ELSE coalesce(h.classification,e.name_classification) END AS classification,
        i.namespace matched_field,coalesce(i.identifier,o.words) matched_value,
        CASE WHEN i.entity_id IS NULL THEN o.objective_ordinal END AS objective_ordinal,
        CASE WHEN i.entity_id IS NULL AND o.entity_id IS NULL THEN coalesce(h.id,e.name_attribute_id) END AS attribute_id,
        CASE WHEN i.entity_id IS NULL AND o.entity_id IS NULL THEN h.value END AS historical_name,
        CASE WHEN i.entity_id IS NOT NULL THEN 0 WHEN lower(e.name)=lower($6) THEN 1 ELSE 2 END priority,
        CASE WHEN i.entity_id IS NOT NULL OR o.entity_id IS NOT NULL OR h.entity_id IS NOT NULL
          THEN ${currentNameEvidence} END AS title_evidence, ${currentTypeEvidence} AS type_evidence
      FROM api.entity e LEFT JOIN identity_matches i ON i.entity_id=e.id LEFT JOIN objective_matches o ON o.entity_id=e.id LEFT JOIN historical_names h ON h.entity_id=e.id AND strpos(lower(e.name),lower($6))=0
      WHERE (NOT $7::bool OR EXISTS(SELECT FROM selected WHERE e.id IN(subject,object)))
        AND (i.entity_id IS NOT NULL OR o.entity_id IS NOT NULL OR strpos(lower(e.name),lower($6))>0
          OR h.entity_id IS NOT NULL)
      UNION ALL
      SELECT r.id,'relationship',r.statement,NULL::jsonb,'evidence',r.source_id,r.id,r.classification,
        coalesce(f.field,CASE WHEN entry_match.exact_transaction THEN r.namespace END),coalesce(f.value,CASE WHEN entry_match.exact_transaction THEN r.transaction_key END),NULL::text,NULL::uuid,NULL::text,
        CASE WHEN f.source_id IS NOT NULL OR entry_match.exact_transaction THEN 1 ELSE 2 END,NULL::jsonb,NULL::jsonb
      FROM api.relationship_search_entry r LEFT JOIN filing_matches f ON f.source_id=r.source_id
      CROSS JOIN LATERAL (SELECT $6<>'' AND r.transaction_match=lower($6) AS exact_transaction) entry_match
      WHERE ${relationshipFilter} AND (f.source_id IS NOT NULL OR entry_match.exact_transaction OR strpos(r.search_text,lower($6))>0)
      UNION ALL
      SELECT s.id,'source',s.publisher||' · '||s.source_key||' v'||s.version,jsonb_build_array(s.publisher||' · '||s.source_key||' v',jsonb_build_object('integer',s.version)),'source',s.id,NULL::uuid,'documented',
        f.field,f.value,NULL::text,NULL::uuid,NULL::text,CASE WHEN f.source_id IS NOT NULL OR lower(s.source_key)=lower($6) THEN 1 ELSE 2 END,NULL::jsonb,NULL::jsonb
      FROM api.source s LEFT JOIN filing_matches f ON f.source_id=s.id
      WHERE (f.source_id IS NOT NULL OR strpos(lower(s.publisher||' '||s.source_key),lower($6))>0)
        AND (NOT $7 OR EXISTS(SELECT FROM api.evidence ev JOIN selected r ON r.id=ev.assertion_id WHERE ev.source_id=s.id))
    ), page AS MATERIALIZED (SELECT * FROM hits WHERE $8='' OR (priority,title,kind,id,destination) > (
        SELECT priority,title,kind,id,destination FROM hits WHERE destination||':'||id::text=$8
      ) /* metric:search_order */ ORDER BY priority,title,kind,id,destination LIMIT $10),
    evidence_details AS MATERIALIZED (
        SELECT h.assertion_id, ${recordEntities("h")} AS entities,
          (SELECT r.statement_parts FROM api.relationship r WHERE r.id=h.assertion_id) AS statement_parts,
          (SELECT d.documentation FROM api.relationship_documentation d WHERE d.assertion_id=h.assertion_id) AS documentation
        FROM page h WHERE h.destination='evidence'
      )
      SELECT ${recordEntities("h","details.entities")} AS entities, h.id,h.kind,h.title,
        CASE WHEN h.kind='relationship' THEN details.statement_parts ELSE h.title_parts END title_parts,
        h.title_evidence,h.type_evidence,h.destination,h.source_id,h.assertion_id,h.classification,h.matched_field,h.matched_value,
        h.objective_ordinal,h.attribute_id,h.historical_name,details.documentation
      FROM page h LEFT JOIN evidence_details details ON details.assertion_id=h.assertion_id
      /* metric:search_order */ ORDER BY h.priority,h.title,h.kind,h.id,h.destination`,
    [
      ...args,
      query,
      args.some(Boolean),
      param(p, "after"),
      identifier,
      pageSize + 1,
    ],
  );
  const page = hits.slice(0, pageSize);
  const last = page.at(-1);
  return {
    hits: page.map((hit) => ({
      ...hit,
      href: routes[hit.destination](hit.id) + (hit.objective_ordinal ? "#stated-objectives" : ""),
    })),
    next:
      hits.length > pageSize && last ? last.destination + ":" + last.id : null,
  };
}
