import { rows, pageEntityIds } from "./client";

export type FiledIdentifier={entity_id:string;name:string;namespace:string;identifier:string;source_id:string};
export async function getPageIdentifiers():Promise<FiledIdentifier[]> {
  const ids=pageEntityIds();
  if (!ids.length) return [];
  return rows<FiledIdentifier>(`WITH identifiers AS MATERIALIZED (SELECT * FROM api.entity_identifier WHERE entity_id=ANY($1::uuid[])),
    names AS MATERIALIZED (SELECT id,name FROM api.entity WHERE id=ANY($1::uuid[]))
    SELECT i.entity_id,n.name,i.namespace,i.identifier,i.source_id FROM identifiers i JOIN names n ON n.id=i.entity_id
    WHERE EXISTS (SELECT FROM identifiers) /* metric:identifier_order */ ORDER BY entity_id,namespace,identifier,source_id`,[ids]);
}
