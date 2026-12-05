import { rows } from "./client";
import { filterArgs, type Params } from "../research";
import type { SourcePointer } from "./types";
export type ReceiptStep = {
  root:string; step:number; payee:string; recipient_name:string; payer:string; payer_name:string|null;
  currency:string; share:string|null; terminal:"committee"|"source"|"unclassified"|"undisclosed"|"cycle"|"limit"; visited:string[]; evidence:SourcePointer[];
};
export function getCommitteeReceiptTrace(targets:string[], params:Params = {}): Promise<ReceiptStep[]> {
  if (!targets.length) return Promise.resolve([]);
  return rows<ReceiptStep>("SELECT * FROM api.committee_receipt_trace($1::uuid[],$2,$3::date,$4::date,$5,$6)",
    [targets,...filterArgs(params)], "committee_receipt_trace");
}
