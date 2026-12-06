import crosswalk from "../../../governance/ntee-focus-v1.json";
import registry from "../ui/metric-registry.json";
import type { Params } from "./research";

export const focusMethod = {
  crosswalkVersion: crosswalk.version,
  scope: registry.stated_focus_rate["1"].scope,
  minimumCount: registry.stated_focus_rate["1"].parameters.minimumCount,
};

export function focusMethodAvailable(params: Params) {
  return (params.focus_crosswalk_version === undefined || params.focus_crosswalk_version === focusMethod.crosswalkVersion)
    && (params.focus_rate_scope === undefined || params.focus_rate_scope === focusMethod.scope);
}
