import { demo } from "../dataset";
import type { PublicEntryIndex } from "./getCompiledPublicEntry";
import type { PublicChainStep } from "../publicChain";
import { optionalCalculation, rows } from "./client";
import { edgeSelect } from "./fragments";

export async function getPublicEntryChains(index?:PublicEntryIndex): Promise<PublicChainStep[][] | undefined> {
  if (!demo) return [];
  if (index) return index.chains;
  return optionalCalculation(async () => {
    const pairs = await rows<{incoming:string;outgoing:string}>(
      "SELECT incoming,outgoing FROM api.public_entry_chain /* metric:recent_large_chains */ ORDER BY currency,position",
    );
    if (!pairs.length) return [];
    const details = await rows<PublicChainStep>(`SELECT detail.* FROM unnest($1::uuid[]) AS picked(id) CROSS JOIN LATERAL (
        ${edgeSelect} WHERE r.id=picked.id LIMIT 1
      ) detail`,
      [[...new Set(pairs.flatMap(p => [p.incoming,p.outgoing]))]]);
    const byId = new Map(details.map(edge => [edge.id,edge]));
    return pairs.flatMap(pair => {
      const first = byId.get(pair.incoming), last = byId.get(pair.outgoing);
      return first && last ? [[first,last]] : [];
    });
  });
}
