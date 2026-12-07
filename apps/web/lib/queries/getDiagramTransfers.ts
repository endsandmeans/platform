import { rows } from "./client";
import { filterArgs, type Params, type Edge } from "../research";
import registry from "../../ui/metric-registry.json";
import { usesDocumentedEvidence } from "../discovery";
import { relationshipFilter } from "./fragments";
import { getSyntheticProfileDiagramInputs, type LiveDiagramBasis } from "./getSyntheticProfileDiagramInputs";

export type TransferMark = {
  assertion_id: string;
  band: "small" | "medium" | "large" | "undisclosed";
  small_share: boolean;
  category: string;
  category_label: string | null;
  quoted_purpose: string | null;
  indicator: "support" | "oppose" | null;
  undisclosed_payer: boolean | null;
};

export type TransferFilingFields = Omit<TransferMark, "band" | "small_share">;

const markProjection = `SELECT assertion_id,category,category_label,quoted_purpose,indicator,undisclosed_payer,
    CASE WHEN amount IS NULL THEN 'undisclosed'
         WHEN abs(amount)<=small THEN 'small' WHEN abs(amount)<=medium THEN 'medium' ELSE 'large' END band,
    coalesce(complete AND gross>0 AND abs(amount)<gross*collapse_share,false) small_share`;

export async function getDiagramTransfers(
  edges: Edge[], params: Params, profileFields?: TransferFilingFields[], liveBasis?: LiveDiagramBasis[],
): Promise<Edge[]> {
  const ids = edges.filter(edge => edge.currency).map(edge => edge.id);
  if (!ids.length) return edges;
  const policy = registry.transfer_diagram["1"].parameters;
  const inputs = profileFields ? await getSyntheticProfileDiagramInputs(edges, profileFields, policy.divisions, liveBasis) : undefined;
  const records = inputs ? await rows<TransferMark>(
    `WITH input AS (SELECT jsonb_array_elements($1::jsonb) AS value),
     details AS (
       SELECT (value->>'assertion_id')::uuid AS assertion_id,value->>'category' AS category,
         value->>'category_label' AS category_label,value->>'quoted_purpose' AS quoted_purpose,
         value->>'indicator' AS indicator,(value->>'undisclosed_payer')::boolean AS undisclosed_payer,
         (value->>'amount')::numeric AS amount,(value->>'small')::numeric AS small,
         (value->>'medium')::numeric AS medium,(value->>'gross')::numeric AS gross,
         (value->>'complete')::boolean AS complete,$2::numeric AS collapse_share
       FROM input
     ) ${markProjection} FROM details`,
    [JSON.stringify(inputs), policy.collapseShare],
  ) : await rows<TransferMark>(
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
     ), details AS (
       SELECT t.assertion_id,t.category,n.category_label,n.quoted_purpose,n.indicator,n.undisclosed_payer,
         t.amount,b.cut[1] AS small,b.cut[2] AS medium,d.gross,d.complete,$9::numeric AS collapse_share
       FROM selected t LEFT JOIN boundaries b USING(currency)
       LEFT JOIN denominators d ON (d.payer,d.currency)=(t.payer,t.currency)
       LEFT JOIN api.transfer_diagram_entry n ON n.assertion_id=t.assertion_id
     ) ${markProjection} FROM details`,
    [...filterArgs(params), ids, 1 / policy.divisions, 2 / policy.divisions, policy.collapseShare, usesDocumentedEvidence(params)], "network_transfer_marks",
  );
  const marks = new Map(records.map(record => [record.assertion_id,record]));
  return edges.map(edge => ({...edge, diagram: marks.get(edge.id)}));
}
