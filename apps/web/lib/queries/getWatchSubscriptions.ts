import { demo } from "../dataset";
import { rows } from "./client";

export type Subscription = {kind:"organization"|"race"; id:string; name:string; locator:string|null; source_id:string|null; local_declaration:boolean};
export async function getWatchSubscriptions(
  context: "organization" | "source",
  id: string,
  compiledOrganization?: Pick<Subscription, "id" | "name">,
): Promise<Subscription[]> {
  if (!demo) return [];
  if (context === "organization") {
    // A current compiled overview comes from the same export-eligible organization population.
    if (compiledOrganization?.id === id) {
      return [{kind: "organization", id, name: compiledOrganization.name,
        locator: null, source_id: null, local_declaration: false}];
    }
    return rows(
      "SELECT 'organization' AS kind,id,name,NULL::text AS locator,NULL::uuid AS source_id,false AS local_declaration FROM api.watch_organization WHERE id=$1", [id],
    );
  }
  return rows(
    "SELECT DISTINCT 'race' AS kind,race_id AS id,race_name AS name,locator,declaration_source AS source_id,declaration_source=$1 AS local_declaration FROM api.race_filing WHERE source_id=$1 OR declaration_source=$1 /* metric:watch_publication */ ORDER BY name,id,locator", [id],
  );
}
