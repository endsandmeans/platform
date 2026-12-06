import { rows } from "./client";
import type { ReceiptStep } from "./getCommitteeReceiptTrace";

export function getContestReceiptTrace(roots:string[]):Promise<ReceiptStep[]> {
  if (!roots.length) return Promise.resolve([]);
  return rows<ReceiptStep>("SELECT * FROM api.contest_live_receipt_trace($1::uuid[])",[roots],"contest_receipt_trace");
}
