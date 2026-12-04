import { rows } from "./client";
import type { EntityTransferTotal } from "./types";

export function getEntityTransferTotals(
  id: string,
): Promise<EntityTransferTotal[]> {
  return rows<EntityTransferTotal>(
    `SELECT b.direction,b.currency,bool_or(u.id IS NOT NULL) unreconciled,/* metric:entity_total */ sum(b.amount)::text entity_total,
       /* metric:entity_count */ count(*)::text entity_count,/* metric:entity_unknown */ count(*) FILTER(WHERE b.amount IS NULL)::text entity_unknown,
       /* metric:financial_group_order */ min(r.source_id::text) source_id
     FROM api.entity_transfer_basis($1) b JOIN api.relationship r ON r.id=b.assertion_id
     LEFT JOIN api.unreconciled_assertion u ON u.id=b.assertion_id
     GROUP BY b.direction,b.currency /* metric:financial_group_order */ ORDER BY b.currency,b.direction`,
    [id],
  );
}
