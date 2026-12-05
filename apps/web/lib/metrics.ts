import catalog from "../ui/metric-registry.json";
import { routes } from "../ui/navigation";

export type MetricId = keyof typeof catalog;
export type MetricDefinition = {
  name: string;
  definition: string;
  formula: string;
  inclusion: string;
  limitations: string;
  methodologyVersion: string;
  kind: string;
  owners: string[];
  labels?: Record<string, string>;
};
export function isMetric(value: string): value is MetricId {
  return Object.hasOwn(catalog, value);
}
export function metricVersion(id: MetricId): string {
  return String(Math.max(...Object.keys(catalog[id]).map(Number)));
}
export function metricDefinition(
  id: MetricId,
  version = metricVersion(id),
): MetricDefinition | undefined {
  const versions: Record<string, MetricDefinition> = catalog[id];
  return Object.hasOwn(versions, version) ? versions[version] : undefined;
}
export function metricName(id: MetricId, version = metricVersion(id)): string {
  return metricDefinition(id, version)!.name;
}
export function metricLabel(id: MetricId, context: string): string {
  const method = metricDefinition(id)!;
  return method.labels?.[context] ?? method.name;
}
export function metricHref(
  id: MetricId,
  version = metricVersion(id),
  scope?: URLSearchParams,
) {
  const query = new URLSearchParams(scope);
  query.set("metric", id);
  query.set("metric_version", version);
  return routes.methodology + "?" + query + "#calculation-method";
}

export function metricIdsFor(owner: string, kind: string): MetricId[] {
  return (Object.keys(catalog) as MetricId[]).filter((id) => {
    const method = metricDefinition(id)!;
    return method.kind === kind && method.owners.includes(owner);
  });
}
