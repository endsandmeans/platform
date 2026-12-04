import type { Documentation } from "./types";
import { rows } from "./client";

type ExportCitation = { source_id: string; stance: string; locator: string };
type ExportRelationship = {
  id: string;
  claim_key: string;
  revision: number;
  subject: string;
  predicate: string;
  object: string;
  statement: string;
  statement_version: number;
  classification: string;
  challenged: boolean;
  unreconciled: boolean;
  documentation: Documentation;
  attribution: string;
  limitations: string;
  methodology: string;
  effective_from: string | null;
  effective_to: string | null;
  effective_start_period: string | null;
  effective_start_precision: string;
  effective_end_period: string | null;
  effective_end_precision: string;
  booking_period: string | null;
  booking_period_precision: string | null;
  source_id: string;
  amount: string | null;
  currency: string | null;
  citations: ExportCitation[];
};
type ExportNode = {
  id: string;
  kind: string;
  name: string;
  source_id: string | null;
  evidence_status: string;
  name_attribute_id: string;
  type_source_id: string;
  type_attribute_id: string;
};
type ExportSource = {
  source_id: string;
  publisher: string;
  source_key: string;
  version: number;
  source_kind: string;
  original_url: string | null;
  publisher_item_url: string | null;
  published_on: string | null;
  filed_on: string | null;
  filing_period: string | null;
  filing_period_precision: string;
  publication_period: string | null;
  publication_period_precision: string;
  reporting_start: string | null;
  reporting_start_precision: string;
  reporting_end: string | null;
  reporting_end_precision: string;
  fiscal_year: number | null;
  calendar_year: number | null;
  retrieved_at: string;
  license: string;
  attribution: string;
  terms_url: string;
  checksum_sha256: string | null;
  extraction: string;
  transformation: string;
};
type ExportRecords = {
  data_version: string;
  methodology_version: string;
  nodes: ExportNode[];
  relationships: ExportRelationship[];
  sources: ExportSource[];
};
// Recheck selected IDs and fetch every disclosed value in one statement snapshot.
// A record withdrawn since graph traversal cannot survive via an earlier JS object.
type ExportResult =
  | { status: "unavailable" }
  | { status: "edition_changed" }
  | { status: "available"; records: ExportRecords };

export async function getNetworkExportRecords(
  focus: string,
  ids: string[],
  selectedVersion: string,
): Promise<ExportResult> {
  const [records] = await rows<ExportRecords>(
    `
 WITH RECURSIVE people AS MATERIALIZED (SELECT id FROM api.entity WHERE kind='person'), candidates AS MATERIALIZED (
   SELECT r.id,r.claim_key,r.revision,r.subject,r.predicate,r.object,r.statement,r.statement_version,r.classification,r.challenged,d.documentation,r.attribution,r.limitations,
          EXISTS(SELECT FROM api.unreconciled_assertion u WHERE u.id=r.id) unreconciled,r.methodology,r.effective_from,r.effective_to,r.effective_start_period,r.effective_start_precision,r.effective_end_period,r.effective_end_precision,t.booking_period,t.booking_period_precision,r.source_id,t.amount::text,t.currency,w.ordinality
   FROM unnest($2::uuid[]) WITH ORDINALITY AS w(id,ordinality)
   JOIN api.relationship r ON r.id=w.id JOIN api.relationship_documentation d ON d.assertion_id=r.id LEFT JOIN api.transfer t ON t.assertion_id=r.id
   WHERE r.subject NOT IN (SELECT id FROM people) AND r.object NOT IN (SELECT id FROM people)
 ), reachable(id) AS (
   SELECT e.id FROM api.entity e WHERE e.id=$1 AND e.kind<>'person'
   UNION SELECT CASE WHEN c.subject=r.id THEN c.object ELSE c.subject END
     FROM reachable r JOIN candidates c ON r.id IN (c.subject,c.object)
 ), selected AS (
   SELECT c.* FROM candidates c WHERE c.subject IN (SELECT id FROM reachable)
 ), nodes AS (
   SELECT e.id,e.kind,e.name,e.name_source_id source_id,e.name_attribute_id,e.type_source_id,e.type_attribute_id,e.type_classification,e.name_classification FROM api.entity e
   WHERE e.id IN (SELECT id FROM reachable)
 ), citations AS (
   SELECT ev.assertion_id,ev.source_id,ev.stance,ev.locator FROM api.evidence ev JOIN selected s ON s.id=ev.assertion_id
 ), sources AS (
   SELECT s.id source_id,s.publisher,s.source_key,s.version,s.source_kind,
     CASE WHEN s.dataset='public_record' AND s.original_url ~ '^https?://' THEN s.original_url END original_url,
     s.publisher_item_url,s.published_on,s.filed_on,s.filing_period,s.filing_period_precision,s.publication_period,s.publication_period_precision,
     s.reporting_start,s.reporting_start_precision,s.reporting_end,s.reporting_end_precision,s.fiscal_year,s.calendar_year,s.retrieved_at,s.license,s.attribution,s.terms_url,to_jsonb(p) - 'source_id' AS reuse_conditions,s.checksum_sha256,s.extraction,s.transformation
   FROM api.source s JOIN api.source_conditions p ON p.source_id=s.id WHERE s.export_allowed AND s.id IN(SELECT source_id FROM citations UNION SELECT source_id FROM nodes UNION SELECT type_source_id FROM nodes)
 ) SELECT publication.data_version,publication.methodology_version,
   (SELECT jsonb_agg(to_jsonb(n)||jsonb_build_object('evidence_status',coalesce(n.name_classification,'unverified')) /* metric:export_order */ ORDER BY n.id) FROM nodes n) nodes,
   COALESCE((SELECT jsonb_agg((to_jsonb(s)-'ordinality')||jsonb_build_object('citations',(
      SELECT jsonb_agg(to_jsonb(c)-'assertion_id' /* metric:export_order */ ORDER BY c.stance,c.source_id,c.locator) FROM citations c WHERE c.assertion_id=s.id
   )) /* metric:export_order */ ORDER BY s.ordinality) FROM selected s),'[]') relationships,
   COALESCE((SELECT jsonb_agg(to_jsonb(v) /* metric:export_order */ ORDER BY v.source_id) FROM sources v),'[]') sources
 FROM api.entity CROSS JOIN api.data_version publication WHERE id=$1 AND api.entity.dataset='synthetic' AND kind<>'person'
 AND EXISTS(SELECT FROM api.source WHERE export_allowed)
 AND NOT EXISTS(SELECT FROM api.source s WHERE NOT s.export_allowed AND
   (s.id IN(SELECT source_id FROM citations UNION SELECT source_id FROM nodes UNION SELECT type_source_id FROM nodes)
    OR EXISTS(SELECT FROM api.entity_source x WHERE x.source_id=s.id AND x.entity_id IN(SELECT id FROM nodes))))`,
    [focus, ids],
  );
  if (!records) return { status: "unavailable" };
  if (records.data_version !== selectedVersion) return { status: "edition_changed" };
  return { status: "available", records };
}
