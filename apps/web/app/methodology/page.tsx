import { ResearchPage } from "../../ui/templates/ResearchPage";
import {
  ResearchSection,
  ResearchLink,
  RecordList,
  BodyText,
} from "../../ui/primitives/ResearchContent";
import { routes } from "../../ui/navigation";
import { rows, demo } from "../../lib/db";
export default async function Methodology() {
  const coverage = await rows(
    "SELECT * FROM api.coverage ORDER BY imported_at DESC",
  );
  return (
    <ResearchPage
      reading
      section="Methods &amp; coverage"
      title="Reading the atlas"
    >
      <ResearchSection title="What the register counts">
        <BodyText>
          Campaigns are ordered by the number of distinct matching relationships
          touching a documented member. A shared donor or a common board member
          alone establishes neither control nor coordination.
        </BodyText>
      </ResearchSection>
      <ResearchSection title="Evidence and uncertainty">
        <BodyText>
          Each relationship identifies its source, locator, attribution and
          methodology. Documented claims require a primary source. Reported
          claims, inferences, disputes and unknowns retain their labels. A
          source can be challenged.
        </BodyText>
      </ResearchSection>
      <ResearchSection title="Accounting boundaries">
        <BodyText>
          Gross transfers include each current transaction touching a campaign
          member once. External funding enters from outside the current
          membership boundary. Totals stay in original currencies. Undisclosed
          amounts are counted separately. A transfer through two members
          establishes no claim about the origin of particular funds.
        </BodyText>
      </ResearchSection>
      <ResearchSection title="Dataset coverage">
        {demo ? (
          <BodyText>
            Synthetic records illustrate the research tools. No real-world
            findings appear in this mode.
          </BodyText>
        ) : coverage.length ? (
          <RecordList
            entries={coverage.map((c) => ({
              id: c.archive_sha256,
              title: c.source.toUpperCase() + " · " + c.period,
              label:
                c.sample_rule + " · Imported " + c.imported_at.toISOString(),
              description:
                c.selected_count +
                " selected from " +
                c.eligible_count +
                " eligible organization-level records in " +
                c.jurisdiction +
                ".",
            }))}
          />
        ) : (
          <BodyText>No source imports have been recorded.</BodyText>
        )}
        <BodyText>
          Registration and filing-index records establish an organization’s
          presence in the source. Funding, outcomes and campaign participation
          require separate evidence.
        </BodyText>
        <ResearchLink
          control="open-project-methodology"
          href={routes.repository}
        >
          Project source and methodology
        </ResearchLink>
      </ResearchSection>
    </ResearchPage>
  );
}
