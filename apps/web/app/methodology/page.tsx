import { PatternLedger } from "../../ui/patterns/PublicDiscovery";
import { getPatternLedger } from "../../lib/queries/getPatternLedger";
import { MechanismExplainers } from "../../ui/patterns/MechanismExplainers";
import { getFocusComparisons } from "../../lib/queries/getFocusComparisons";
import { FocusComparison } from "../../ui/patterns/FocusComparison";
import {mechanismMethods} from "../../lib/mechanismMethods";
import { EntityPurposes } from "../../ui/patterns/StatedObjectives";
import { getStatedObjectives } from "../../lib/queries/getStatedObjectives";
import { LastDocumented } from "../../ui/patterns/LastDocumented";
import { display } from "../../ui/format";
import { isMetric, metricDefinition, metricVersion } from "../../lib/metrics";
import { MetricDefinitionFields } from "../../ui/patterns/MetricDefinitionFields";
import { publishedPage } from "../../lib/publishedPage";
import { PublishedDataVersion } from "../../ui/primitives/PublishedDataVersion";
import { getCalculationRecords } from "../../lib/queries/getCalculationRecords";
import { param, type Params } from "../../lib/research";
import { copy } from "../../ui/copy";
import { sourceCitation, calculationCitation } from "../../ui/citations";
import type { ImportCheck } from "../../lib/queries/types";
import { getImportCoverage } from "../../lib/queries/getImportCoverage";
import { ResearchPage } from "../../ui/templates/ResearchPage";
import {
  ResearchSection,
  ResearchLink,
  RecordList,
  BodyText,
} from "../../ui/primitives/ResearchContent";
import { routes } from "../../ui/navigation";
import { demo } from "../../lib/dataset";
async function Methodology({
  searchParams,
}: {
  searchParams: Promise<Params>;
}) {
  const p = await searchParams,
    metric = param(p, "metric");
  const requestedVersion = param(p, "metric_version");
  const version = isMetric(metric)
    ? requestedVersion || metricVersion(metric)
    : "";
  const definition = isMetric(metric)
    ? metricDefinition(metric, version)
    : undefined;
  const showLedger = Boolean(
    definition &&
    isMetric(metric) &&
    version === metricVersion(metric) &&
    definition.kind !== "order" &&
    !["drawn_graph_counts", "search_page_count", "watch_publication", ...mechanismMethods].includes(metric),
  );
  const [coverage, records] = await Promise.all([
    getImportCoverage(),
    showLedger ? getCalculationRecords(metric, p) : Promise.resolve([]),
  ]);
  const method = mechanismMethods.find(id => id === metric);
  const ledger = method && version === metricVersion(method)
    ? await getPatternLedger(method,p,param(p,"data_version"),param(p,"after")) : null;
  const comparisons = await getFocusComparisons(metric === "stated_focus_rate" ? records.slice(0,50).map(row => row.id) : [],p);
  const objectives = await getStatedObjectives("entity", records.slice(0, 50).flatMap(row => row.entities?.map(e => e.id) ?? []));
  const next = new URLSearchParams();
  for (const [k, v] of Object.entries(p))
    if (typeof v === "string") next.set(k, v);
  if (records.length > 50) next.set("after", records[49].id);
  if (ledger?.next) next.set("after",ledger.next);
  return (
    <ResearchPage
      reading
      section={copy.methodologySection}
      title={copy.methodologyTitle}
    >
      <ResearchSection id="calculation-method" title={copy.countingHeading}>
        <MechanismExplainers topic={param(p,"explainer")} version={param(p,"explainer_version")} metric={metric} metricVersion={version} />
        {metric && (
          <>
            {definition ? (
              <MetricDefinitionFields
                definition={definition}
                version={version}
              />
            ) : (
              <BodyText>{copy.calculationUnavailable}</BodyText>
            )}
            {ledger && <PatternLedger ledger={ledger} next={routes.methodology + "?" + next}/>}
            {showLedger && (
              <>
                <RecordList
                  order="ledger_order"
                  control="open-calculation-record"
                  entries={records.slice(0, 50).map((r) => ({
                    id: r.id,
                    detail: <><FocusComparison result={comparisons.get(r.id)} params={p} /><EntityPurposes entities={r.entities} records={objectives} showNames={r.destination === "evidence"} /></>,
                    title: display.statement(r.title_parts, r.title),
                    href: r.href,
                    label: r.documentation ? <>{copy.calculationBasisLabels[r.basis]}{copy.separator}<LastDocumented date={r.documentation} citedSourceId={r.source_id} assertionId={r.assertion_id} /></> : copy.calculationBasisLabels[r.basis],
                    citation: sourceCitation(r),
                    description: r.currency
                      ? copy.markUnreconciled(copy.calculationAmount(r.amount, r.currency), r.unreconciled)
                      : undefined,
                  }))}
                />
                {!records.length && (
                  <BodyText>{copy.noCalculationRecords}</BodyText>
                )}
                {records.length > 50 && (
                  <ResearchLink
                    control="next-calculation-records"
                    href={routes.methodology + "?" + next}
                  >
                    {copy.nextCalculationRecords}
                  </ResearchLink>
                )}
              </>
            )}
          </>
        )}
        <BodyText>{copy.countingDescription}</BodyText>
        <BodyText>{copy.displayedCountsMethod}</BodyText>
        <BodyText>{copy.periodFilterDescription}</BodyText>
      </ResearchSection>
      <ResearchSection title={copy.evidenceStandardsHeading}>
        <BodyText>{copy.evidenceStandardsDescription}</BodyText>
      </ResearchSection>
      <ResearchSection title={copy.accountingHeading}>
        <BodyText>{copy.accountingDescription}</BodyText>
      </ResearchSection>
      <ResearchSection title={copy.coverageHeading}>
        <PublishedDataVersion />
        {demo && <BodyText>{copy.syntheticCoverageDescription}</BodyText>}
        {coverage.length ? (
          <RecordList
            order="import_order"
            entries={coverage.map((c) => ({
              id: c.archive_sha256,
              citation: calculationCitation("import", {
                archive: c.archive_sha256,
              }),
              title: c.source.toUpperCase() + copy.separator + c.period,
              label:
                c.sample_rule +
                copy.importedPrefix +
                display.timestamp(c.imported_at),
              description: copy.markUnreconciled(
                display.number(c.selected_count) +
                copy.sampleSelectedFrom +
                display.number(c.eligible_count) +
                copy.sampleEligibleCoverage +
                c.jurisdiction + ".", c.reconciliation_status === "unreconciled"),
            }))}
          />
        ) : (
          <BodyText>{copy.noImportsDescription}</BodyText>
        )}
        <BodyText>{copy.registrationCoverageLimit}</BodyText>
      </ResearchSection>
      <ResearchSection title={copy.reconciliationHeading} id="publisher-checks">
        <BodyText>{copy.reconciliationLimit}</BodyText>
        {coverage.map(c => (
          <BodyText key={c.source + c.archive_sha256 + c.sample_rule}>
            {c.source.toUpperCase() + copy.separator + c.period + copy.separator + copy.importResultLabels[c.reconciliation_status]}
            {(Object.keys(copy.importCheckLabels) as ImportCheck[]).map(key => {
              const status = c.reconciliation_checks[key];
              return status ? copy.separator + copy.importCheckLabels[key] + " " + copy.importCheckStatuses[status] : "";
            })}
          </BodyText>
        ))}
      </ResearchSection>
      <ResearchSection title={copy.sourceSelectionHeading} id="source-selection">
        <BodyText>{copy.provisionalSourceSelection}</BodyText>
        {!demo && <BodyText>{copy.officialSourceScope}</BodyText>}
        <BodyText>{copy.missingSourceCoverage}</BodyText>
        <BodyText>{copy.unevenDisclosure}</BodyText>
        <BodyText>
          <ResearchLink control="open-disclosure-guidance" href={routes.contributorDisclosureGuidance}>
            {copy.disclosureGuidanceLink}
          </ResearchLink>
        </BodyText>
        <ResearchLink
          control="open-project-methodology"
          href={routes.repository}
        >
          {copy.projectMethodologyLink}
        </ResearchLink>
      </ResearchSection>
    </ResearchPage>
  );
}

export default publishedPage(Methodology, routes.methodology);
