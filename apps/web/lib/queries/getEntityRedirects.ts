import { rows } from "./client";

export function getEntityRedirects(
  ids: string[],
): Promise<{ origin: string; survivor: string }[]> {
  return rows(
    "SELECT origin,survivor FROM api.entity_redirect WHERE origin=ANY($1::uuid[])",
    [ids],
  );
}
