import { rows } from "./client";
import type { Claim } from "./types";
export function getClaim(id: string): Promise<Claim[]> {
  return rows<Claim>(
    `SELECT r.*,d.documentation,r.id AS assertion_id,s.name src,o.name dst,
       jsonb_build_array(
         jsonb_build_object('id',s.id,'name',s.name,'source_id',s.name_source_id,'attribute_id',s.name_attribute_id,'classification',s.name_classification),
         jsonb_build_object('id',o.id,'name',o.name,'source_id',o.name_source_id,'attribute_id',o.name_attribute_id,'classification',o.name_classification)
       ) participants,
       (SELECT f.value FROM api.filing_field f WHERE f.source_id=r.source_id AND f.field='TRAN_ID') AS filing_transaction_id,
       t.transaction_key,t.namespace transaction_namespace,t.booked_on,t.booking_period,t.amount::text,t.currency,t.category transaction_category
     FROM api.relationship r JOIN api.relationship_documentation d ON d.assertion_id=r.id LEFT JOIN api.transfer t ON t.assertion_id=r.id JOIN api.entity s ON s.id=r.subject JOIN api.entity o ON o.id=r.object WHERE r.id=$1`,
    [id], "claim_evidence",
  );
}
