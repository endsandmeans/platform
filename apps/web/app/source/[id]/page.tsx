import { getWatchSubscriptions } from "../../../lib/queries/getWatchSubscriptions";
import { WatchSubscriptions } from "../../../ui/patterns/WatchSubscriptions";
import { ContestFilingFields } from "../../../ui/patterns/RacePage";
import { getContestSource } from "../../../lib/queries/getContestSource";
import { ParticipantLocators } from "../../../ui/patterns/FilingParticipants";
import { getParticipantLocators } from "../../../lib/queries/getParticipantLocators";
import { SourceFactClocks } from "../../../ui/patterns/DisclosureHistory";
import { getSourceFactClocks } from "../../../lib/queries/getSourceFactClocks";
import { getDirectoryEntities } from "../../../lib/queries/getDirectoryEntities";
import { display } from "../../../ui/format";
import { MetricMethodLink } from "../../../ui/primitives/ResearchContent";
import { publishedPage } from "../../../lib/publishedPage";
import {
  MissingResearchRecord,
  AttributeSuppressionNotice,
} from "../../../ui/patterns/SuppressionNotice";
import { EntityAttributes } from "../../../ui/patterns/EntityAttributes";
import { getEntityAttributes } from "../../../lib/queries/getEntityAttributes";
import {
  OfficialEventTimeline,
  BeneficiaryStatements,
} from "../../../ui/patterns/OutcomeEvidence";
import { getRecordedOutcomes } from "../../../lib/queries/getRecordedOutcomes";
import { getBeneficiaryStatements } from "../../../lib/queries/getBeneficiaryStatements";
import { EntityPurposes, StatedObjectives } from "../../../ui/patterns/StatedObjectives";
import { getStatedObjectives } from "../../../lib/queries/getStatedObjectives";
import { getSourceLocators } from "../../../lib/queries/getSourceLocators";
import { type Params } from "../../../lib/research";
import { sourceCitation } from "../../../ui/citations";
import { copy } from "../../../ui/copy";
import { getSourceRecord } from "../../../lib/queries/getSourceRecord";
import { getSourceVersions } from "../../../lib/queries/getSourceVersions";
import { getFilingFields } from "../../../lib/queries/getFilingFields";
import { ResearchPage } from "../../../ui/templates/ResearchPage";
import { routes } from "../../../ui/navigation";
import {
  ResearchSection,
  ResearchLink,
  RecordFields,
  RecordList,
} from "../../../ui/primitives/ResearchContent";
import { notFound } from "next/navigation";
import { demo } from "../../../lib/dataset";
import { uuid } from "../../../lib/research";
async function Page({
  params,
  searchParams,
}: {
  searchParams: Promise<Params>;
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!uuid(id)) notFound();
  const [s] = await getSourceRecord(id);
  if (!s) return <MissingResearchRecord kind="source" id={id} />;
  const [history, details, attributes, events, beneficiaries, entities] =
    await Promise.all([
      getSourceVersions(s.publisher, s.source_key),
      getFilingFields(id),
      getEntityAttributes("source", id),
      getRecordedOutcomes("source", id),
      getBeneficiaryStatements("source", id),
      getDirectoryEntities(id),
    ]);
  const objectives = await getStatedObjectives("source", id, entities.map(e => e.id));
  const contestFilings = await getContestSource(id);
  const participantLines = await getParticipantLocators(id);
  const subscriptions = await getWatchSubscriptions("source",id);
  const clocks = await getSourceFactClocks(id);
  const raw = (await searchParams).assertion;
  const assertion = typeof raw === "string" && raw.length <= 60 * 37 ? raw : "";
  const assertions = assertion.split(",");
  const references =
    assertions.length <= 60 && assertions.every(uuid)
      ? await getSourceLocators(id, assertions)
      : [];
  return (
    <ResearchPage
      section={copy.sourceVersionPrefix + display.number(s.version)}
      title={s.publisher}
      lead={entities.length ? <EntityPurposes entities={entities} records={objectives.filter(o => !o.source_entry)} /> : undefined}
      description={s.source_key}
    >
      {subscriptions.length > 0 && <WatchSubscriptions items={subscriptions} />}
      <RecordFields
        citation={sourceCitation({
          ...s,
          assertion_id: references.length ? assertion : null,
        })}
        entries={[
          [copy.sourceTypeLabel, s.source_kind],
          [
            copy.sourceLocatorLabel,
            references.length
              ? references.map((c) => c.locator).join(copy.locatorSeparator)
              : s.source_key,
          ],
          [copy.filingDateLabel, display.period(s.filing_period)],
          [copy.reportingStartLabel, display.period(s.reporting_start)],
          [copy.reportingEndLabel, display.period(s.reporting_end)],
          [copy.fiscalYearLabel, display.period(s.fiscal_year)],
          [copy.calendarYearLabel, display.period(s.calendar_year)],
          [copy.publisherFilingClock, s.publisher_filed_at ? display.timestamp(s.publisher_filed_at) : display.period(s.filing_period) ?? copy.valueUnknown],
          [copy.siteReleaseClock, s.first_published_at ? display.timestamp(s.first_published_at) : copy.valueUnknown],
          [copy.retrievedLabel, display.timestamp(s.retrieved_at)],
          [copy.publicationDateLabel, display.period(s.publication_period)],
          [copy.extractionLabel, s.extraction],
          [copy.transformationLabel, s.transformation],
          [copy.reuseConditionsLabel, s.license],
          [copy.requiredAttributionLabel, s.attribution],
          [copy.sourceTermsScopeLabel, s.source_scope],
          [copy.personalDataConditionsLabel, s.personal_data],
          [copy.commercialUseConditionsLabel, s.commercial_use],
          [
            copy.sourceRedistributionLabel,
            s.redistribution_allowed
              ? copy.permittedWithinScope
              : copy.withheldByTerms,
          ],
          [
            copy.sourceExportLabel,
            s.export_allowed ? copy.permittedWithinScope : copy.withheldByTerms,
          ],
          [copy.checksumLabel, s.checksum_sha256 ?? copy.unavailableChecksum],
          ...details.map((d) => [d.field, d.value] as const),
        ]}
      />
      <ContestFilingFields filings={contestFilings} />
      <ParticipantLocators lines={participantLines}/>
      <SourceFactClocks facts={clocks}/>
      {details.length > 1 && <MetricMethodLink metric="field_order" />}
      {references.length > 1 && <MetricMethodLink metric="citation_order" />}
      <AttributeSuppressionNotice kind="source" id={id} />
      <EntityAttributes attributes={attributes} source />
      <OfficialEventTimeline events={events} source />
      <BeneficiaryStatements statements={beneficiaries} source />
      <StatedObjectives records={objectives.filter(o => o.source_entry)} source />
      {s.publisher_item_url && (
        <ResearchSection title={copy.publisherRecordsHeading}>
          <ResearchLink
            control="open-publisher-item"
            href={s.publisher_item_url}
          >
            {copy.publisherItemAction}
          </ResearchLink>
        </ResearchSection>
      )}
      {!demo && /^https?:\/\//.test(s.original_url) && (
        <ResearchLink control="open-publisher-file" href={s.original_url}>
          {copy.originalFileAction}
        </ResearchLink>
      )}
      <ResearchSection title={copy.availableVersionsHeading}>
        <RecordList
          order="version_order"
          control="open-source-version"
          entries={history.map((h) => ({
            id: h.id,
            citation: sourceCitation(h),
            title: copy.versionLinkPrefix + display.number(h.version),
            href: routes.source(h.id),
          }))}
        />
      </ResearchSection>
    </ResearchPage>
  );
}

export default publishedPage(Page, routes.source);
