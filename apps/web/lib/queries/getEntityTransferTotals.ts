import { rows } from "./client";
import type { EntityTransferTotal } from "./types";

export function getEntityTransferTotals(
  id: string,
): Promise<EntityTransferTotal[]> {
  return rows<EntityTransferTotal>(
    `SELECT b.direction,b.currency,sum(b.amount)::text entity_total,
       count(*)::text entity_count,count(*) FILTER(WHERE b.amount IS NULL)::text entity_unknown,
       min(r.source_id::text) source_id
     FROM api.entity_transfer_basis($1) b JOIN api.relationship r ON r.id=b.assertion_id
     GROUP BY b.direction,b.currency ORDER BY b.currency,b.direction`,
    [id],
  );
}
