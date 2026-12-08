import { rows } from "./client";
import type { Claim } from "./types";
export function getClaim(id: string): Promise<Claim[]> {
  return rows<Claim>(
    `WITH claim AS MATERIALIZED (SELECT * FROM api.relationship WHERE id=$1),
     participants AS MATERIALIZED (
       SELECT * FROM api.entity WHERE id=ANY(ARRAY(SELECT subject FROM claim UNION SELECT object FROM claim))
     )
     SELECT r.*,d.documentation,r.id AS assertion_id,s.name src,o.name dst,
       jsonb_build_array(
         jsonb_build_object('id',s.id,'name',s.name,'source_id',s.name_source_id,'attribute_id',s.name_attribute_id,'classification',s.name_classification),
         jsonb_build_object('id',o.id,'name',o.name,'source_id',o.name_source_id,'attribute_id',o.name_attribute_id,'classification',o.name_classification)
       ) participants,
       (SELECT f.value FROM api.filing_field f WHERE f.source_id=r.source_id AND f.field='TRAN_ID') AS filing_transaction_id,
       t.transaction_key,t.namespace transaction_namespace,t.booked_on,t.booking_period,t.amount::text,t.currency,t.category transaction_category
     FROM claim r
     JOIN LATERAL (
       SELECT api.documentation_age(
          jsonb_agg(jsonb_build_object('source_id',f.id,'period',coalesce(f.publication_period,f.filing_period))),
          api.documentation_day(),p.older_after_days,p.version
       ) AS documentation
       FROM (
         SELECT r.dataset,r.source_id
         UNION ALL SELECT e.dataset,e.source_id FROM api.filing_evidence e
         WHERE (e.dataset,e.assertion_id)=(r.dataset,r.id) AND e.stance='supports'
       ) cited
       JOIN LATERAL (SELECT id,publication_period,filing_period FROM api.source f
          WHERE (f.dataset,f.id)=(cited.dataset,cited.source_id) OFFSET 0) f ON true
       CROSS JOIN api.relationship_age_policy p
       GROUP BY p.older_after_days,p.version
       OFFSET 0
     ) d ON true
     LEFT JOIN (SELECT * FROM api.transfer WHERE assertion_id=$1 OFFSET 0) t ON t.assertion_id=r.id
     JOIN participants s ON s.id=r.subject JOIN participants o ON o.id=r.object`,
    [id], "claim_evidence",
  );
}
