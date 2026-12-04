import { rows } from "./client";
import type { Claim } from "./types";
export function getClaim(id: string): Promise<Claim[]> {
  return rows<Claim>(
    `SELECT r.*,r.id AS assertion_id,s.name src,o.name dst FROM api.relationship r JOIN api.entity s ON s.id=r.subject JOIN api.entity o ON o.id=r.object WHERE r.id=$1`,
    [id],
  );
}
