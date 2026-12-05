import { rows } from "./client";
export type DisclosureLink = {
  earlier_assertion:string; later_assertion:string; source_id:string; currency:string;
  locator:string; publisher_filed_at:Date; first_published_at:Date|null;
};
export function getDisclosureLinks(id:string): Promise<DisclosureLink[]> {
  return rows<DisclosureLink>("SELECT * FROM api.disclosure_reference WHERE entity_id=$1 /* metric:disclosure_timing */ ORDER BY publisher_filed_at,source_id,earlier_assertion,later_assertion", [id], "entity_disclosure_references");
}
