import { rows } from "./client";
import type { FinancialTotal } from "./types";
export function getCampaignFinancialTotals(
  id: string,
): Promise<FinancialTotal[]> {
  return rows<FinancialTotal>(
    `SELECT t.*, EXISTS(SELECT FROM api.campaign_transfer_basis($1) b
      JOIN api.unreconciled_assertion u ON u.id=b.assertion_id WHERE b.currency=t.currency) unreconciled, (SELECT r.source_id FROM api.campaign_transfer_basis($1) b
    JOIN api.relationship r ON r.id=b.assertion_id WHERE b.currency=t.currency /* metric:financial_group_order */ ORDER BY r.id LIMIT 1) AS source_id
    FROM api.campaign_totals($1) t`,
    [id],
  );
}
