import { demo } from "../dataset";
import type { PublicEntryIndex } from "./getCompiledPublicEntry";
import type { PublicChainStep } from "../publicChain";
import { optionalCalculation, rows } from "./client";

export async function getPublicEntryChains(index?:PublicEntryIndex): Promise<PublicChainStep[][] | undefined> {
  if (!demo) return [];
  if (index) return index.chains;
  return optionalCalculation(async () => {
    const pairs = await rows<{incoming:string;outgoing:string}>(
      "SELECT incoming,outgoing FROM api.public_entry_live_chain() /* metric:recent_large_chains */ ORDER BY currency,chain_rank",
    );
    if (!pairs.length) return [];
    const details = await rows<PublicChainStep>("SELECT * FROM api.public_entry_chain_details($1::uuid[])",
      [[...new Set(pairs.flatMap(p => [p.incoming,p.outgoing]))]]);
    const byId = new Map(details.map(edge => [edge.id,edge]));
    return pairs.flatMap(pair => {
      const first = byId.get(pair.incoming), last = byId.get(pair.outgoing);
      return first && last ? [[first,last]] : [];
    });
  });
}
