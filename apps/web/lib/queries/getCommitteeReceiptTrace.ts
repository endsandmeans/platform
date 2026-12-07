import { rows } from "./client";
import { demo } from "../dataset";
import { filterArgs, type Params } from "../research";
import type { SourcePointer } from "./types";
export type ReceiptStep = {
  root:string; step:number; payee:string; recipient_name:string; payer:string; payer_name:string|null;
  currency:string; share:string|null; terminal:"committee"|"source"|"unclassified"|"undisclosed"|"cycle"|"limit"; visited:string[]; evidence:SourcePointer[];
};
export function getCommitteeReceiptTrace(targets:string[], params:Params = {}): Promise<ReceiptStep[]> {
  if (!targets.length) return Promise.resolve([]);
  const scope = filterArgs(params);
  if (demo && targets.length === 1 && !scope.some(Boolean)) {
    return rows<ReceiptStep>("SELECT * FROM api.synthetic_committee_receipt_trace($1::uuid)", targets);
  }
  return rows<ReceiptStep>("SELECT * FROM api.committee_receipt_trace($1::uuid[],$2,$3::date,$4::date,$5,$6)",
    [targets,...scope], "committee_receipt_trace");
}
