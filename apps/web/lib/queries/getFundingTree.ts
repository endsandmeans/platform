import metrics from "../../ui/metric-registry.json";
import { demo } from "../dataset";
import { filterArgs, uuid, type Params } from "../research";
import { getCurrentWatchIndex } from "./getCurrentWatchIndex";
import { collectPageEntityIds, rows } from "./client";
import { getFocusComparisons, type FocusResult } from "./getFocusComparisons";
import { getStatedObjectives, type StatedObjective } from "./getStatedObjectives";

export type TreeLine = {
  assertion_id: string; source_id: string; payer: string | null; payee: string; payee_name: string;
  name_source_id: string; name_attribute_id: string; amount: string | null; currency: string;
  first_period: string | null; last_period: string | null; out_share: string | null; in_share: string | null;
  small: boolean; undisclosed: boolean; unreconciled: boolean; purpose: string | null; purpose_code: string | null;
  independent_expenditure: boolean; indicator: "support" | "oppose" | null; candidate: string | null;
};
export type FundingNode = {
  entry?: string; depth: number; outgoing: TreeLine[]; undisclosed: TreeLine[];
};
export type FundingTreeData = {
  limited: boolean; next?: string; nodes: Map<string, FundingNode>; cycles: Set<string>;
  comparisons: Map<string, FocusResult>; objectives: StatedObjective[];
};

export async function getFundingTree(origin: string, params: Params): Promise<FundingTreeData> {
  const policy = metrics.funding_tree["1"].parameters;
  const nodes = new Map<string, FundingNode>();
  const tree: FundingTreeData = { limited:false, nodes, cycles:new Set(), comparisons:new Map(), objectives:[] };
  if (!demo) return tree;
  function start() {
    nodes.clear();
    nodes.set(origin, {depth:0, outgoing:[], undisclosed:[]});
  }
  function attach(records: TreeLine[], depth: number) {
    const discovered: string[] = [];
    for (const record of records) {
      if (record.undisclosed) {
        nodes.get(record.payee)!.undisclosed.push(record);
        continue;
      }
      nodes.get(record.payer!)!.outgoing.push(record);
      if (!nodes.has(record.payee)) {
        nodes.set(record.payee, {entry:record.assertion_id, depth:depth+1, outgoing:[], undisclosed:[]});
        discovered.push(record.payee);
      }
    }
    return discovered;
  }
  const liveLevel = (parents: string[], outgoing: boolean, limit: number, after?: string, includeShares = true) => rows<TreeLine>(
    "SELECT * FROM api.funding_tree_live_level($1::uuid[],$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)",
    [parents,...filterArgs(params),outgoing,limit,metrics.transfer_diagram["1"].parameters.collapseShare,after ?? null,includeShares],
  );
  function page(records: TreeLine[]) {
    start();
    tree.limited = true;
    const lines = records.slice(0,metrics.funding_tree_page["1"].parameters.pageSize);
    if (records.length > lines.length) tree.next = lines[lines.length-1].assertion_id;
    attach(lines,0);
  }
  const index = filterArgs(params).some(Boolean) ? undefined : await getCurrentWatchIndex();
  try {
    const compiled = index?.statement("fundingTreeCoverage").get();
    const level: typeof liveLevel = compiled && index
      ? async (parents: string[], outgoing: boolean, size: number, after = "") => {
          const records = index.statement("fundingTreeLevel").all({
            parents:JSON.stringify(parents), outgoing:Number(outgoing), size, after:after.toLowerCase(),
          }).map(row => JSON.parse(String(row.payload)) as TreeLine);
          collectPageEntityIds(records);
          return records;
        }
      : liveLevel;
    start();
    if (typeof params.after === "string" && uuid(params.after)) {
      page(await level([origin],true,metrics.funding_tree_page["1"].parameters.pageSize+1,params.after));
    } else {
      const pageSize = metrics.funding_tree_page["1"].parameters.pageSize;
      let frontier = [origin];
      let remaining = policy.maximumLines;
      let rootRecords: TreeLine[] = [];
      const levels: { parents: string[]; depth: number; records: TreeLine[] }[] = [];
      for (let depth=0; frontier.length && depth<=policy.defaultDepth; depth++) {
        // Each level supplies the admitted frontier for the next depth.
        const records = await level(frontier,depth<policy.defaultDepth,remaining+1,undefined,Boolean(compiled));
        if (depth === 0) rootRecords = records;
        if (records.length > remaining) {
          // Reuse the established live root-page selection when the tree overflows.
          page(compiled ? rootRecords : await liveLevel([origin],true,pageSize+1));
          break;
        }
        remaining -= records.length;
        levels.push({parents:frontier,depth,records});
        frontier = attach(records,depth);
      }
      if (!compiled && !tree.limited) {
        // Only calculate shares for lines this snapshot will display. Each
        // page still uses every admitted payment in its currency denominator.
        start();
        for (const {parents,depth,records} of levels) {
          for (let offset=0; offset<records.length; offset+=pageSize) {
            const size = records.slice(offset,offset+pageSize).length;
            // Keep share calculations and their paging in the same reader snapshot.
            attach(await liveLevel(parents,depth<policy.defaultDepth,size,records[offset-1]?.assertion_id),depth);
          }
        }
      }
    }
  } finally {
    index?.close();
  }
  // A repeated destination may also close a cycle across two branches.
  function reaches(start: string, end: string) {
    const seen = new Set<string>();
    const stack = [start];
    while (stack.length) {
      const next = stack.pop()!;
      if (next === end) return true;
      if (seen.has(next)) continue;
      seen.add(next);
      for (const edge of nodes.get(next)!.outgoing) stack.push(edge.payee);
    }
    return false;
  }
  for (const [payer,node] of nodes) {
    for (const edge of node.outgoing) {
      if (nodes.get(edge.payee)!.entry !== edge.assertion_id && reaches(edge.payee,payer))
        tree.cycles.add(edge.assertion_id);
    }
  }
  const ids = [...nodes.keys()];
  [tree.comparisons,tree.objectives] = await Promise.all([
    getFocusComparisons(ids,params,origin), getStatedObjectives("entity",ids),
  ]);
  return tree;
}
