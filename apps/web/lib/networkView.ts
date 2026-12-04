import { getEntity } from "./queries/getEntity";
import { getNetworkRelationships } from "./queries/getNetworkRelationships";
import { getNetworkBranchRelationships } from "./queries/getNetworkBranchRelationships";
import { readBranches, expandNetwork, branchLimits } from "./networkBranches";
import { findVisiblePath, traceMode } from "./networkPath";
import { param, uuid, type Params } from "./research";

// Both the explorer and download derive their membership from this reader-scoped view.
export async function loadNetworkView(params: Params) {
  const id = param(params, "focus");
  if (!uuid(id)) return null;
  const depth = Math.max(
    1,
    Math.min(
      branchLimits.distance,
      Number.parseInt(param(params, "depth")) || 1,
    ),
  );
  const [[entity], base] = await Promise.all([
    getEntity(id),
    getNetworkRelationships(params, id, depth),
  ]);
  if (!entity) return null;
  const branches = await expandNetwork(
    id,
    base,
    readBranches(param(params, "branches")),
    (root, limit) => getNetworkBranchRelationships(params, root, limit),
  );
  const target = param(params, "traceTo"),
    mode = traceMode(param(params, "traceMode"));
  const path = mode ? findVisiblePath(branches.edges, id, target, mode) : [];
  return { id, entity, depth, target, mode, path, ...branches };
}
