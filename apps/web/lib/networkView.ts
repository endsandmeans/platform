import { networkDepth } from "./discovery";
import { getEntityRedirects } from "./queries/getEntityRedirects";
import { getEntity } from "./queries/getEntity";
import { getNetworkRelationships } from "./queries/getNetworkRelationships";
import { getNetworkBranchRelationships } from "./queries/getNetworkBranchRelationships";
import { readBranches, expandNetwork } from "./networkBranches";
import { findVisiblePath, traceMode } from "./networkPath";
import { param, uuid, type Params } from "./research";

// Both the explorer and download derive their membership from this reader-scoped view.
export async function loadNetworkView(params: Params) {
  const focus = param(params, "focus");
  if (!uuid(focus)) return null;
  const requested = readBranches(param(params, "branches"));
  const trace = param(params, "traceTo");
  const requestedIds = [
    focus,
    ...requested.flatMap((branch) => branch.path),
    ...(uuid(trace) ? [trace] : []),
  ];
  const redirects = new Map(
    (await getEntityRedirects(requestedIds)).map((r) => [r.origin, r.survivor]),
  );
  const resolve = (key: string) => redirects.get(key) ?? key;
  const id = resolve(focus);
  const depth = networkDepth(params);
  const [[entity], base] = await Promise.all([
    getEntity(id),
    getNetworkRelationships(params, id, depth),
  ]);
  if (!entity) return null;
  const branches = await expandNetwork(
    id,
    base,
    requested.map((branch) => ({ ...branch, path: branch.path.map(resolve) })),
    (root, limit) => getNetworkBranchRelationships(params, root, limit),
  );
  const target = resolve(trace),
    mode = traceMode(param(params, "traceMode"));
  const path = mode ? findVisiblePath(branches.edges, id, target, mode) : [];
  return { id, entity, depth, target, mode, path, ...branches };
}
