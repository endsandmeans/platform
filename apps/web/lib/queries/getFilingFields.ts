import { rows } from "./client";

export function getFilingFields(
  id: string,
): Promise<{ field: string; value: string; source_id: string }[]> {
  return rows<{ field: string; value: string; source_id: string }>(
    "SELECT field,value,source_id FROM api.filing_field WHERE source_id=$1 /* metric:field_order */ ORDER BY field",
    [id],
  );
}
