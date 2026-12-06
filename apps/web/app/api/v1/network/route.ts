import { focusMethod, focusMethodAvailable } from "../../../../lib/focusMethod";
import {mechanismMethods} from "../../../../lib/mechanismMethods";
import {
  metricHref,
  metricVersion,
  type MetricId,
} from "../../../../lib/metrics";
import { loadNetworkView } from "../../../../lib/networkView";
import { getNetworkExportRecords } from "../../../../lib/queries/getNetworkExportRecords";
import { getFilterOptions } from "../../../../lib/queries/getFilterOptions";
import { anchorMetric, usesDocumentedEvidence } from "../../../../lib/discovery";
import { getPublishedDataVersion } from "../../../../lib/queries/getPublishedDataVersion";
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
  // Filter admission, branch membership and the initial release must describe
  // one reader snapshot even for a download opened without a pinned edition.
  const selection = await withReaderSnapshot(async () => {
    const options = Object.keys(filters).some(k => k !== "from" && k !== "to")
      ? await getFilterOptions() : [];
    const invalid = Object.entries(filters).some(([key, value]) =>
      key === "from" || key === "to" ? !date(value) :
        !options.some(o => o.key === key && (o.value === value || (key === "place" && o.label === value)))
    );
    if (invalid) return null;
    const version = await getPublishedDataVersion();
    const view = await loadNetworkView(params);
    return { version, view };
  }, day);
  if (!selection) return Response.json({ error: copy.exportFilterUnavailable }, { status: 400, headers });
  const { view, version } = selection;
  if (!view)
    return Response.json(
      { error: copy.recordUnavailableHeading },
      { status: 404, headers },
    );
  const result = await withReaderSnapshot(() => getNetworkExportRecords(
    view.id,
    view.edges.map((e) => e.id),
    version,
  ), day);
  if (result.status === "unavailable")
    return Response.json(
      { error: copy.recordUnavailableHeading },
      { status: 404, headers },
    );
  if (result.status === "edition_changed" || !focusMethodAvailable(params) ||
      (params.data_version !== undefined && params.data_version !== version))
    return Response.json({ error: copy.editionUnavailableHeading }, { status: 409, headers });
  const { records } = result;
  const available = new Set(records.relationships.map((r) => r.id));
  const visibleNodes = new Set(records.nodes.map((n) => n.id));
  const branches = view.open.filter((b) =>
    b.path.every((id) => visibleNodes.has(id)),
  );
  const path = view.path.every((e) => available.has(e.id))
    ? view.path.map((e) => e.id)
    : [];
  const edition = { version: records.data_version, day };
  // Rebuild from export-eligible records only. Raw person paths and trace
  // targets must never reappear in a citation or a Content-Location header.
  const ranking = usesDocumentedEvidence(params) ? anchorMetric(params) : null;
  const evidenceScope = ranking ? { basis: "documented", order: ranking } : {};
  const eligible = { ...filters, ...evidenceScope, focus: view.id, depth: String(view.depth),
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
        stated_focus_rate: {
          crosswalk_version: focusMethod.crosswalkVersion,
          scope: focusMethod.scope,
          minimum_count: focusMethod.minimumCount,
          method: editionLink(metricHref("stated_focus_rate", metricVersion("stated_focus_rate"), new URLSearchParams(filters)), edition),
        },
        mechanism_labels: mechanismMethods.map(metric=>({metric,version:metricVersion(metric),href:editionLink(metricHref(metric),edition)})),
        organization_attributes: {
          version: metricVersion("organization_attributes"),
          href: editionLink(metricHref("organization_attributes"), edition),
          distribution_scope: "edition-type-jurisdiction-period-filter-unit",
          receipt_trace_version: metricVersion("committee_receipt_trace"),
        },
        transfer_diagram: {
          version: metricVersion("transfer_diagram"),
          href: editionLink(metricHref("transfer_diagram"), edition),
          distribution_scope: "reader-edition-per-original-currency",
        },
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
        basis: ranking ? "documented" : "all",
        order: ranking,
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
