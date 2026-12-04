import { rows } from "./client";
import type { Claim } from "./types";
export function getClaim(id: string): Promise<Claim[]> {
  return rows<Claim>(
    `SELECT r.*,d.documentation,r.id AS assertion_id,s.name src,o.name dst,
       (SELECT f.value FROM api.filing_field f WHERE f.source_id=r.source_id AND f.field='TRAN_ID') AS filing_transaction_id,
       t.transaction_key,t.namespace transaction_namespace,t.booked_on,t.booking_period,t.amount::text,t.currency,t.category transaction_category
     FROM api.relationship r JOIN api.relationship_documentation d ON d.assertion_id=r.id LEFT JOIN api.transfer t ON t.assertion_id=r.id JOIN api.entity s ON s.id=r.subject JOIN api.entity o ON o.id=r.object WHERE r.id=$1`,
    [id],
  );
}
