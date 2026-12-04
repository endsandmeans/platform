import {
  metricHref,
  metricVersion,
  type MetricId,
} from "../../../../lib/metrics";
import { loadNetworkView } from "../../../../lib/networkView";
import { getNetworkExportRecords } from "../../../../lib/queries/getNetworkExportRecords";
import { getFilterOptions } from "../../../../lib/queries/getFilterOptions";
import { date } from "../../../../lib/research";
import { demo } from "../../../../lib/dataset";
import { branchLimits, formatBranches } from "../../../../lib/networkBranches";
import {
  filterFields,
  queryValue,
  routes,
  type Params,
} from "../../../../ui/navigation";
import { copy } from "../../../../ui/copy";

export async function GET(request: Request) {
  if (!demo)
    return Response.json(
      { error: copy.recordUnavailableHeading },
      { status: 404, headers: { "Cache-Control": "private, no-store" } },
    );
  const input = new URL(request.url).searchParams,
    params: Params = {};
  for (const key of input.keys()) {
    const values = input.getAll(key);
    params[key] = values.length === 1 ? values[0] : values;
  }
  const headers = {
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
  };
  const filters: Record<string, string> = {};
  for (const field of filterFields) {
    const value = queryValue(params, field);
    if (value) filters[field] = value;
  }
  const options = Object.keys(filters).some(k => k !== "from" && k !== "to")
    ? await getFilterOptions() : [];
  const invalid = Object.entries(filters).some(([key, value]) =>
    key === "from" || key === "to" ? !date(value) :
      !options.some(o => o.key === key && (o.value === value || (key === "place" && o.label === value)))
  );
  if (invalid) return Response.json({ error: copy.exportFilterUnavailable }, { status: 400, headers });
  const view = await loadNetworkView(params);
  if (!view)
    return Response.json(
      { error: copy.recordUnavailableHeading },
      { status: 404, headers },
    );
  const [records] = await getNetworkExportRecords(
    view.id,
    view.edges.map((e) => e.id),
  );
  if (!records)
    return Response.json(
      { error: copy.recordUnavailableHeading },
      { status: 404, headers },
    );
  const available = new Set(records.relationships.map((r) => r.id));
  const visibleNodes = new Set(records.nodes.map((n) => n.id));
  const branches = view.open.filter((b) =>
    b.path.every((id) => visibleNodes.has(id)),
  );
  const path = view.path.every((e) => available.has(e.id))
    ? view.path.map((e) => e.id)
    : [];
  return Response.json(
    {
      schema_version: 1,
      dataset: demo ? "synthetic" : "public_record",
      methodology: {
        version: records.methodology_version,
        href: routes.methodology,
        scope: copy.networkExplorerLimits,
        path_selection: copy.networkPathMethod,
        ordering: (
          [
            "export_order",
            "record_order",
            "branch_order",
            "path_order",
          ] satisfies MetricId[]
        ).map((metric) => ({
          metric,
          version: metricVersion(metric),
          href: metricHref(metric),
        })),
      },
      view: {
        focus: view.id,
        depth: view.depth,
        filters,
        branches: formatBranches(branches),
        partial: true,
        limits: branchLimits,
        trace: {
          target: visibleNodes.has(view.target) ? view.target : null,
          mode: view.mode,
          assertion_ids: path,
        },
      },
      ...records,
    },
    {
      headers: {
        ...headers,
        "Content-Disposition":
          'attachment; filename="ends-and-means-network-v1.json"',
      },
    },
  );
}
