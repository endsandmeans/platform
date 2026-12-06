import { demo } from "../dataset";
import { rows } from "./client";
import { recordEntities, filtered } from "./fragments";
import { filterArgs, type Params, uuid } from "../research";
import { isAnchorMetric } from "../discovery";
import { routes } from "../../ui/navigation";
import type { Documentation, NamedEntity, SourcePointer } from "./types";

type BasisRow = SourcePointer & {
  entities: NamedEntity[] | null;
  id: string;
  title: string;
  unreconciled: boolean;
  documentation: Documentation | null;
  title_parts?: import("../../ui/format").DisplayPart[] | null;
  destination: "entity" | "campaign" | "source" | "evidence";
  amount: string | null;
  currency: string | null;
  basis: "source" | "relationship" | "transfer" | "membership" | "entity";
};
export type CalculationRecord = BasisRow & { href: string };
const coverage = {
  entities: `SELECT e.id,e.name title,CASE WHEN e.kind='campaign' THEN 'campaign' ELSE 'entity' END destination,e.name_source_id source_id,NULL::uuid assertion_id,e.name_classification classification,'entity' basis FROM api.entity e`,
  records:
    "SELECT id,publisher||' · '||source_key title,'source' destination,id source_id,NULL::uuid assertion_id,'documented' classification,'source' basis FROM api.source",
  claims:
    "SELECT id,statement title,statement_parts AS title_parts,'evidence' destination,source_id,id assertion_id,classification,'relationship' basis FROM api.relationship",
};
const buckets = {
  gross_known: "true",
  transaction_count: "true",
  external_known: "NOT b.payer_in AND b.payee_in",
  internal_known: "b.payer_in AND b.payee_in",
  outgoing_known: "b.payer_in AND NOT b.payee_in",
  unknown_amounts: "b.amount IS NULL",
};

export async function getCalculationRecords(
  metric: string,
  params: Params,
): Promise<CalculationRecord[]> {
  const { campaign, currency, after } = params;
  if (after && (typeof after !== "string" || !uuid(after))) return [];
  let sql: string,
    args: unknown[] = [];
  if (Object.hasOwn(coverage, metric)) {
    sql = `SELECT v.*,NULL::text amount,NULL::text currency FROM (${coverage[metric as keyof typeof coverage]}) v`;
  } else if (demo && metric === "funding_tree" && typeof params.entity === "string" && uuid(params.entity)
    && (params.direction === "incoming" || params.direction === "outgoing")
    && (!currency || (typeof currency === "string" && /^[A-Z]{3}$/.test(currency)))) {
    sql = `SELECT b.id,coalesce(r.statement,s.source_key||' · '||b.source_anchor) title,r.statement_parts title_parts,
      CASE WHEN b.assertion_id IS NULL THEN 'source' ELSE 'evidence' END destination,
      b.source_id,b.assertion_id,b.source_anchor,'documented' classification,'transfer' basis,b.amount::text,b.currency
      FROM api.funding_tree_basis($1,$2,$3,$4,$5) b JOIN api.source s ON s.id=b.source_id
      LEFT JOIN api.relationship r ON r.id=b.assertion_id
      WHERE (CASE WHEN $7='incoming' THEN b.payee ELSE b.payer END)=$6::uuid AND ($8::text IS NULL OR b.currency=$8)`;
    args = [...filterArgs(params),params.entity,params.direction,currency || null];
  } else if (demo && metric === "stated_focus_rate") {
    sql = `SELECT r.id,r.statement title,r.statement_parts AS title_parts,'evidence' destination,
      r.source_id,r.id assertion_id,r.classification,'transfer' basis,b.amount::text,b.currency
      FROM api.scoped_org_transfers($1,$2,$3,$4,$5) b JOIN api.relationship r ON r.id=b.assertion_id`;
    args = filterArgs(params);
  } else if (
    metric === "import" &&
    typeof params.archive === "string" &&
    /^[a-f0-9]{64}$/.test(params.archive)
  ) {
    sql =
      "SELECT id,publisher||' · '||source_key title,'source' destination,id source_id,NULL::uuid assertion_id,'documented' classification,'source' basis,NULL::text amount,NULL::text currency FROM api.source WHERE checksum_sha256=$1";
    args = [params.archive];
  } else if (
    isAnchorMetric(metric) &&
    typeof params.anchor === "string" &&
    uuid(params.anchor)
  ) {
    sql = `SELECT r.id,r.statement title,statement_parts AS title_parts,'evidence' destination,r.source_id,r.id assertion_id,r.classification,
      'relationship' basis,NULL::text amount,NULL::text currency
      FROM api.anchor_metric_records($1,$2,$3,$4,$5,$6) a JOIN api.relationship r ON r.id=a.assertion_id WHERE a.anchor_id=$7`;
    args = [...filterArgs(params), metric, params.anchor];
  } else if (
    Object.hasOwn(buckets, metric) &&
    typeof params.members === "string" &&
    typeof currency === "string" &&
    /^[A-Z]{3}$/.test(currency)
  ) {
    const members = params.members.split(",");
    if (members.length > 101 || !members.every(uuid)) return [];
    sql = `SELECT r.id,r.statement title,statement_parts AS title_parts,'evidence' destination,r.source_id,r.id assertion_id,r.classification,
      'transfer' basis,b.amount::text,b.currency FROM api.boundary_transfer_basis($1,$2,$3,$4,$5,$6) b
      JOIN api.relationship r ON r.id=b.assertion_id WHERE b.currency=$7 AND ${buckets[metric as keyof typeof buckets]}`;
    args = [members, ...filterArgs(params), currency];
  } else if (
    typeof campaign === "string" &&
    uuid(campaign) &&
    metric === "rank"
  ) {
    sql = `WITH selected AS (${filtered}),members AS (SELECT subject FROM api.relationship WHERE predicate='member_of' AND object=$6 AND NOT challenged AND classification='documented')
      SELECT s.id,s.statement title,statement_parts AS title_parts,'evidence' destination,s.source_id,s.id assertion_id,s.classification,'relationship' basis,NULL::text amount,NULL::text currency
      FROM selected s WHERE EXISTS(SELECT FROM members m WHERE m.subject IN(s.subject,s.object))`;
    args = [...filterArgs(params), campaign];
  } else if (
    ["entity_total", "entity_count", "entity_unknown"].includes(metric) &&
    typeof params.entity === "string" &&
    uuid(params.entity) &&
    typeof params.direction === "string" &&
    ["incoming", "outgoing", "self"].includes(params.direction) &&
    typeof currency === "string" &&
    /^[A-Z]{3}$/.test(currency)
  ) {
    sql = `SELECT r.id,r.statement title,statement_parts AS title_parts,'evidence' destination,r.source_id,r.id assertion_id,r.classification,
      'transfer' basis,b.amount::text,b.currency
      FROM api.entity_transfer_basis($1) b JOIN api.relationship r ON r.id=b.assertion_id
      WHERE b.direction=$2 AND b.currency=$3 AND ($4 <> 'entity_unknown' OR b.amount IS NULL)`;
    args = [params.entity, params.direction, currency, metric];
  } else if (
    Object.hasOwn(buckets, metric) &&
    typeof campaign === "string" &&
    uuid(campaign) &&
    typeof currency === "string" &&
    /^[A-Z]{3}$/.test(currency)
  ) {
    sql = `SELECT r.id,r.statement title,statement_parts AS title_parts,'evidence' destination,r.source_id,r.id assertion_id,r.classification,
      'transfer' basis,b.amount::text,b.currency FROM api.campaign_transfer_basis($1) b
      JOIN api.relationship r ON r.id=b.assertion_id WHERE b.currency=$2 AND ${buckets[metric as keyof typeof buckets]}
      UNION ALL SELECT id,statement,statement_parts,'evidence',source_id,id,classification,'membership',NULL,NULL
      FROM api.relationship WHERE predicate='member_of' AND object=$1 AND NOT challenged`;
    args = [campaign, currency];
  } else return [];
  args.push(after || null);
  const result = await rows<BasisRow>(
    `WITH dates AS MATERIALIZED (SELECT assertion_id,documentation FROM api.relationship_documentation)
     SELECT ${recordEntities("contributions")} AS entities, contributions.*, (SELECT d.documentation FROM dates d WHERE d.assertion_id=contributions.assertion_id) documentation,
       EXISTS(SELECT FROM api.unreconciled_assertion u WHERE u.id=contributions.assertion_id) unreconciled FROM (${sql}) contributions WHERE ($${args.length}::uuid IS NULL OR id > $${args.length}) /* metric:ledger_order */ ORDER BY id LIMIT 51`,
    args,
    // The tree denominator joins the full admitted transfer and contributor population.
    // Reuse the population plan across currencies and cursor pages.
    metric === "funding_tree" ? "funding_tree_ledger_v1" : undefined,
  );
  return result.map((r) => ({ ...r, href: r.source_anchor && r.destination === "source" ? routes.source(r.source_id!) + "#" + r.source_anchor : routes[r.destination](r.id) }));
}
