import { rows } from "./client";
import { filterArgs, type Params } from "../research";
import type { FinancialTotal } from "./types";
export function getNetworkFinancialTotals(
  members: string[],
  params: Params,
): Promise<FinancialTotal[]> {
  return rows(
    `WITH basis AS MATERIALIZED (
      SELECT assertion_id,currency FROM api.boundary_transfer_basis($1,$2,$3,$4,$5,$6)
    )
    SELECT t.*, EXISTS(
      SELECT FROM basis b JOIN api.unreconciled_assertion u ON u.id=b.assertion_id
      WHERE b.currency=t.currency
    ) unreconciled, (
      SELECT r.source_id FROM basis b JOIN api.relationship r ON r.id=b.assertion_id
      WHERE b.currency=t.currency /* metric:financial_group_order */ ORDER BY r.id LIMIT 1
    ) source_id
    FROM api.boundary_totals($1,$2,$3,$4,$5,$6) t`,
    [members, ...filterArgs(params)], "network_boundary_financial_totals",
  );
}
