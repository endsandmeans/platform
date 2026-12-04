import { rows } from "./client";

export async function getSuppressionNotice(
  kind: "assertion" | "entity" | "source",
  id: string,
  attributeOnly = false,
): Promise<boolean> {
  const [result] = await rows<{ present: boolean }>(
    `SELECT EXISTS(SELECT FROM api.suppression_notice WHERE target_kind=$1 AND target_id=$2
       AND (NOT $3::boolean OR notice='attribute')) AS present`,
    [kind, id, attributeOnly],
  );
  return result.present;
}
