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
} from "../../../../ui/navigation";
import { comparisonDay, editionLink, requestParams, sharedViewHref } from "../../../../ui/sharedView";
import { withReaderSnapshot } from "../../../../lib/queries/withReaderSnapshot";
import { atlasBrand } from "../../../../ui/brand";
import { copy } from "../../../../ui/copy";

export async function GET(request: Request) {
  if (!demo)
    return Response.json(
      { error: copy.recordUnavailableHeading },
      { status: 404, headers: { "Cache-Control": "private, no-store" } },
    );
  const params = requestParams(new URL(request.url).searchParams);
  const day = comparisonDay(params);
  const headers = {
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
  };
  if (params.as_of !== undefined && params.as_of !== day)
    return Response.json({ error: copy.invalidComparisonDay }, { status: 400, headers });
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
  const [records] = await withReaderSnapshot(() => getNetworkExportRecords(
    view.id,
    view.edges.map((e) => e.id),
  ), day);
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
  if (params.data_version !== undefined && params.data_version !== records.data_version)
    return Response.json({ error: copy.editionUnavailableHeading }, { status: 409, headers });
  const edition = { version: records.data_version, day };
  // Rebuild from export-eligible records only. Raw person paths and trace
  // targets must never reappear in a citation or a Content-Location header.
  const eligible = { ...filters, focus: view.id, depth: String(view.depth),
    branches: formatBranches(branches), traceTo: visibleNodes.has(view.target) ? view.target : "",
    traceMode: view.mode ?? "" };
  const shared = sharedViewHref(routes.networkExport, eligible, edition);
  return Response.json(
    {
      schema_version: 1,
      dataset: demo ? "synthetic" : "public_record",
      methodology: {
        version: records.methodology_version,
        href: editionLink(routes.methodology, edition),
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
          href: editionLink(metricHref(metric), edition),
        })),
      },
      view: {
        as_of: day,
        scope: "anchor-network",
        period: filters.from || filters.to ? "selected" : "all-recorded",
        evidence_legend: copy.graphEvidenceLegend,
        limitation: copy.connectionLimitation,
        href: shared,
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
        "Content-Location": shared,
        "Content-Disposition":
          'attachment; filename="' + atlasBrand.networkDownloadFilename + '"',
      },
    },
  );
}
