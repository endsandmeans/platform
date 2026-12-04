import { rows } from "./client";

export async function hasUnreconciledImports(): Promise<boolean> {
  const [result] = await rows<{ failed: boolean }>(
    "SELECT EXISTS(SELECT FROM api.coverage WHERE reconciliation_status='unreconciled') AS failed",
  );
  return result.failed;
}
