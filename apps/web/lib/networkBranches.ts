import { uuid, type Edge } from "./research";

export const branchLimits = {
  branches: 4,
  pages: 3,
  pageSize: 8,
  distance: 2,
  rows: 50,
} as const;
export type Branch = { path: string[]; pages: number };
export type OpenBranch = Branch & { name: string; hasMore: boolean };
export function readBranches(value: string): Branch[] {
  const result = new Map<string, Branch>();
  for (const token of value
    .slice(0, 512)
    .split(",")
    .slice(0, branchLimits.branches)) {
    const [chain, count, ...extra] = token.split("~");
    const path = chain.split(".");
    if (
      extra.length ||
      !count ||
      !/^[1-9]$/.test(count) ||
      Number(count) > branchLimits.pages ||
      path.length > branchLimits.distance ||
      !path.every(uuid) ||
      new Set(path).size !== path.length
    )
      continue;
    result.set(chain, { path, pages: Number(count) });
  }
  return [...result.values()] /* metric:branch_order */.sort(
    (a, b) =>
      a.path.length - b.path.length ||
      a.path.join(".").localeCompare(b.path.join(".")),
  );
}
export const formatBranches = (branches: Branch[]) =>
  branches.map((b) => b.path.join(".") + "~" + b.pages).join(",");
export function changeBranch(
  branches: Branch[],
  path: string[],
  pages: number,
) {
  const branch = path.join(".");
  const retained = branches.filter((b) => {
    const key = b.path.join(".");
    return key !== branch && (pages > 0 || !key.startsWith(branch + "."));
  });
  if (pages > 0) retained.push({ path, pages });
  return formatBranches(retained);
}
function distancesFrom(focus: string, edges: Edge[]) {
  const neighbors = new Map<string, Set<string>>();
  for (const { subject, object } of edges) {
    if (!neighbors.has(subject)) neighbors.set(subject, new Set());
    if (!neighbors.has(object)) neighbors.set(object, new Set());
    neighbors.get(subject)!.add(object);
    neighbors.get(object)!.add(subject);
  }
  const distances = new Map([[focus, 0]]),
    frontier = [focus];
  for (const node of frontier) {
    for (const next of neighbors.get(node) ?? []) {
      if (distances.has(next)) continue;
      distances.set(next, distances.get(node)! + 1);
      frontier.push(next);
    }
  }
  return distances;
}
// Rebuild from the baseline and the surviving branches on each request. A
// relationship supplied by two branches survives removing either of them.
export async function expandNetwork(
  focus: string,
  base: Edge[],
  requested: Branch[],
  load: (id: string, limit: number) => Promise<Edge[]>,
) {
  const visible = new Map(base.map((e) => [e.id, e]));
  const distances = distancesFrom(focus, base);
  const origins = new Map<string, string[]>(
    [...distances.keys()].map((id) => [id, []]),
  );
  const names = new Map<string, string>();
  const recordNames = (e: Edge) => {
    names.set(e.subject, e.src);
    names.set(e.object, e.dst);
  };
  base.forEach(recordNames);
  const children = new Map<string, Set<string>>(),
    open: OpenBranch[] = [];
  let limited = false;
  for (const branch of requested) {
    const parent = branch.path.slice(0, -1),
      root = branch.path.at(-1)!;
    const allowed = parent.length
      ? children.get(parent.join("."))?.has(root)
      : distances.has(root);
    const distance = parent.length
      ? (distances.get(branch.path[0]) ?? Infinity) + parent.length
      : (distances.get(root) ?? Infinity);
    if (!allowed || distance >= branchLimits.distance) continue;
    const limit = branch.pages * branchLimits.pageSize;
    // A child's admission depends on the preceding branch's eligible endpoints.
    const records = await load(root, limit + 1);
    const endpoints = new Set<string>(),
      key = branch.path.join(".");
    for (const edge of records.slice(0, limit)) {
      if (!visible.has(edge.id) && visible.size >= branchLimits.rows) {
        limited = true;
        continue;
      }
      visible.set(edge.id, edge);
      recordNames(edge);
      const next = edge.subject === root ? edge.object : edge.subject;
      endpoints.add(next);
      if (!origins.has(next) && distance + 1 < branchLimits.distance)
        origins.set(next, branch.path);
    }
    children.set(key, endpoints);
    open.push({
      ...branch,
      name: names.get(root) ?? root,
      hasMore: records.length > limit,
    });
  }
  for (const [id, distance] of distances)
    if (distance >= branchLimits.distance) origins.delete(id);
  return { edges: [...visible.values()], open, origins, limited };
}
