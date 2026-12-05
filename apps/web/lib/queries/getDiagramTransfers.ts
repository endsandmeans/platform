import { rows } from "./client";
import { filterArgs, type Params, type Edge } from "../research";
import registry from "../../ui/metric-registry.json";
import { usesDocumentedEvidence } from "../discovery";
import { relationshipFilter } from "./fragments";

export type TransferMark = {
  assertion_id: string;
  band: "small" | "medium" | "large" | "undisclosed";
  small_share: boolean;
  category: string;
  category_label: string | null;
  quoted_purpose: string | null;
  indicator: "support" | "oppose" | null;
  undisclosed_payer: boolean;
};

export async function getDiagramTransfers(edges: Edge[], params: Params): Promise<Edge[]> {
  const ids = edges.filter(edge => edge.currency).map(edge => edge.id);
  if (!ids.length) return edges;
  const policy = registry.transfer_diagram["1"].parameters;
  const records = await rows<TransferMark>(
    `WITH eligible AS MATERIALIZED (SELECT assertion_id,payer,amount,currency,category FROM api.transfer),
     scoped AS MATERIALIZED (
       SELECT id FROM api.relationship r WHERE ${relationshipFilter}
         AND (NOT $10::boolean OR (r.classification='documented' AND NOT r.challenged))
     ), selected AS MATERIALIZED (
       SELECT t.* FROM eligible t WHERE t.assertion_id=ANY($6::uuid[])
     ), boundaries AS (
       SELECT currency, /* metric:transfer_diagram */ percentile_disc(ARRAY[$7,$8]::double precision[])
         WITHIN GROUP (/* metric:transfer_diagram */ ORDER BY abs(amount)) AS cut
       FROM eligible WHERE currency IN (SELECT currency FROM selected) AND amount IS NOT NULL
       GROUP BY currency
     ), denominators AS (
       SELECT t.payer,t.currency, /* metric:transfer_diagram */ sum(abs(t.amount)) AS gross,
              bool_and(t.amount IS NOT NULL) AS complete
       FROM eligible t JOIN scoped ON scoped.id=t.assertion_id
       WHERE t.payer IN (SELECT payer FROM selected)
       GROUP BY t.payer,t.currency
     )
     SELECT t.assertion_id,t.category,n.category_label,n.quoted_purpose,n.indicator,n.undisclosed_payer,
       CASE WHEN t.amount IS NULL THEN 'undisclosed'
            WHEN abs(t.amount)<=b.cut[1] THEN 'small' WHEN abs(t.amount)<=b.cut[2] THEN 'medium' ELSE 'large' END band,
       coalesce(d.complete AND d.gross>0 AND abs(t.amount)<d.gross*$9::numeric,false) small_share
     FROM selected t LEFT JOIN boundaries b USING(currency)
     LEFT JOIN denominators d ON (d.payer,d.currency)=(t.payer,t.currency)
     LEFT JOIN api.transfer_diagram_entry n ON n.assertion_id=t.assertion_id`,
    [...filterArgs(params), ids, 1 / policy.divisions, 2 / policy.divisions, policy.collapseShare, usesDocumentedEvidence(params)], "network_transfer_marks",
  );
  const marks = new Map(records.map(record => [record.assertion_id,record]));
  return edges.map(edge => ({...edge, diagram: marks.get(edge.id)}));
}
