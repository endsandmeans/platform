import { rows } from "./client";

export type VisibleTransferTotal = { currency:string; received:string|null; sent:string|null; unknown_received:string; unknown_sent:string };

export function getVisibleTransferTotals(entity: string, assertions: string[]): Promise<VisibleTransferTotal[]> {
  if (!assertions.length) return Promise.resolve([]);
  return rows<VisibleTransferTotal>(
    `SELECT b.currency,
       CASE WHEN bool_or(b.direction IN ('incoming','self')) THEN
         /* metric:visible_transfer_totals */ sum(b.amount) FILTER (WHERE b.direction IN ('incoming','self')) ELSE 0 END::text received,
       CASE WHEN bool_or(b.direction IN ('outgoing','self')) THEN
         /* metric:visible_transfer_totals */ sum(b.amount) FILTER (WHERE b.direction IN ('outgoing','self')) ELSE 0 END::text sent,
       /* metric:visible_transfer_totals */ count(*) FILTER (WHERE b.amount IS NULL AND b.direction IN ('incoming','self'))::text unknown_received,
       /* metric:visible_transfer_totals */ count(*) FILTER (WHERE b.amount IS NULL AND b.direction IN ('outgoing','self'))::text unknown_sent
     FROM api.entity_transfer_basis($1) b WHERE b.assertion_id=ANY($2::uuid[])
     GROUP BY b.currency /* metric:visible_transfer_totals */ ORDER BY b.currency`,
    [entity,assertions]
  );
}
