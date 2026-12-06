import { getFocusComparisons } from "../../../lib/queries/getFocusComparisons";
import { FocusComparison } from "../../../ui/patterns/FocusComparison";
import { getStatedObjectives } from "../../../lib/queries/getStatedObjectives";
import { EntityPurposes } from "../../../ui/patterns/StatedObjectives";
import { LastDocumented } from "../../../ui/patterns/LastDocumented";
import { display } from "../../../ui/format";
import { publishedPage } from "../../../lib/publishedPage";
import { MissingResearchRecord } from "../../../ui/patterns/SuppressionNotice";
import { copy } from "../../../ui/copy";
import { sourceCitation } from "../../../ui/citations";
import { CitedValue } from "../../../ui/primitives/Citations";
import { getClaim } from "../../../lib/queries/getClaim";
import { getClaimCitations } from "../../../lib/queries/getClaimCitations";
import { ResearchPage } from "../../../ui/templates/ResearchPage";
import { routes } from "../../../ui/navigation";
import {
  ResearchSection,
  ResearchLink,
  SupportingText,
  RecordFields,
  RecordList,
} from "../../../ui/primitives/ResearchContent";
import { notFound } from "next/navigation";

import { uuid, human } from "../../../lib/research";
async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!uuid(id)) notFound();
  const [claim] = await getClaim(id);
  if (!claim) return <MissingResearchRecord kind="assertion" id={id} />;
  const comparisons = await getFocusComparisons(claim.currency ? [id] : []);
  const { participants } = claim;
  const [citations, objectives] = await Promise.all([getClaimCitations(id), getStatedObjectives("entity", participants.map(e => e.id))]);
  return (
    <ResearchPage
      section={copy.evidenceRevisionPrefix + display.number(claim.revision)}
      title={
        <CitedValue value={display.statement(claim.statement_parts, claim.statement)} citation={sourceCitation(claim)} />
      }
      lead={<EntityPurposes entities={participants} records={objectives} />}
      description={
        <>
          <ResearchLink
            control="open-claim-subject"
            href={routes.entity(claim.subject)}
          >
            {claim.src}
          </ResearchLink>{" "}
          {copy.separator}
          {human(claim.predicate)}
          {copy.separator}{" "}
          <ResearchLink
            control="open-claim-object"
            href={routes.entity(claim.object)}
          >
            {claim.dst}
          </ResearchLink>
        </>
      }
    >
      <SupportingText><LastDocumented date={claim.documentation} citedSourceId={claim.source_id} assertionId={claim.id} /></SupportingText>
      <SupportingText>{copy.documentationReference(claim.documentation.as_of, claim.documentation.threshold_days)}</SupportingText>
      <RecordFields
        citation={sourceCitation(claim)}
        entries={[
          [copy.evidenceClassLabel, claim.classification],
          [
            copy.evidenceChallengeLabel,
            claim.challenged
              ? copy.publishedChallenge
              : copy.noPublishedChallenge,
          ],
          [copy.attributedToLabel, claim.attribution],
          [copy.effectiveFromLabel, display.period(claim.effective_start_period)],
          [copy.effectiveToLabel, display.period(claim.effective_end_period)],
          [copy.methodologyVersionLabel, claim.methodology],
          [copy.limitationsLabel, claim.limitations],
        ]}
      />
      <ResearchSection title={copy.claimReviewHeading}>
        <SupportingText>
          {claim.review_rule && claim.review_rule_version
            ? copy.automatedClaimReview(
                claim.review_rule,
                claim.review_rule_version,
              )
            : copy.humanClaimReview}
          {copy.separator}
          {display.timestamp(claim.review_time)}
        </SupportingText>
        {claim.review_rule_basis && (
          <SupportingText>{claim.review_rule_basis}</SupportingText>
        )}
      </ResearchSection>
      {claim.currency && (
        <ResearchSection title={copy.transferRecordHeading}>
          <RecordFields
            citation={sourceCitation(claim)}
            entries={[
              [
                copy.transferOriginalAmountLabel,
                copy.calculationAmount(claim.amount, claim.currency),
              ],
              [copy.transferBookingDateLabel, display.period(claim.booking_period)],
              [copy.transferCategoryLabel, claim.transaction_category],
              [copy.transferRegisterLabel, claim.transaction_namespace],
              [copy.transferIdentifierLabel, claim.transaction_key],
              ...(claim.filing_transaction_id
                ? [
                    [
                      copy.filingTransactionIdentifierLabel,
                      claim.filing_transaction_id,
                    ] as const,
                  ]
                : []),
            ]}
          />
        </ResearchSection>
      )}
      {comparisons.has(id) && (
        <ResearchSection title={copy.focusComparison.heading}>
          <FocusComparison result={comparisons.get(id)} />
        </ResearchSection>
      )}
      <ResearchSection title={copy.relatedCitationsHeading}>
        <RecordList
          order="citation_order"
          control="open-cited-source"
          entries={citations.map((c) => ({
            id: c.id + c.stance,
            citation: sourceCitation(c),
            href: routes.source(c.id),
            label: c.stance + copy.separator + c.locator,
            title:
              c.publisher +
              copy.separator +
              c.source_key +
              copy.sourceVersionSeparator +
              display.number(c.version),
          }))}
        />
      </ResearchSection>
    </ResearchPage>
  );
}

export default publishedPage(Page, routes.evidence);
