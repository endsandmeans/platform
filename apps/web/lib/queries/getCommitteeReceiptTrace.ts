import { gunzipSync } from "node:zlib";
import { collectPageEntityIds, rows } from "./client";
import { demo } from "../dataset";
import { filterArgs, type Params } from "../research";
import { getCurrentWatchIndex } from "./getCurrentWatchIndex";
import type { SourcePointer } from "./types";
export type ReceiptStep = {
  root:string; step:number; payee:string; recipient_name:string; payer:string; payer_name:string|null;
  currency:string; share:string|null; terminal:"committee"|"source"|"unclassified"|"undisclosed"|"cycle"|"limit"; visited:string[]; evidence:SourcePointer[];
};
export async function getCommitteeReceiptTrace(targets:string[], params:Params = {}): Promise<ReceiptStep[]> {
  if (!targets.length) return [];
  const scope = filterArgs(params);
  if (demo && targets.length === 1 && !scope.some(Boolean)) {
    const index = await getCurrentWatchIndex();
    if (index) {
      try {
        const record = index.statement("profileReceiptTrace").get(targets[0]);
        if (record) {
          if (!(record.payload instanceof Uint8Array)) throw new Error("Invalid compiled receipt trace");
          const trace = JSON.parse(gunzipSync(record.payload).toString("utf8")) as ReceiptStep[];
          collectPageEntityIds(trace);
          return trace;
        }
      } finally {
        index.close();
      }
    }
    return rows<ReceiptStep>("SELECT * FROM api.synthetic_committee_receipt_trace($1::uuid)", targets);
  }
  return rows<ReceiptStep>("SELECT * FROM api.committee_receipt_trace($1::uuid[],$2,$3::date,$4::date,$5,$6)",
    [targets,...scope], "committee_receipt_trace");
}
