import { rows, demo } from "../../lib/db";
export default async function Methodology() {
  const coverage = await rows(
    "SELECT * FROM api.coverage ORDER BY imported_at DESC",
  );
  return (
    <article>
      <p className="eyebrow">Methods &amp; coverage</p>
      <h1>Reading the atlas</h1>
      <h2>What the register counts</h2>
      <p>
        Campaigns are ordered by the number of distinct matching relationships
        touching a documented member. A shared donor or a common board member
        alone establishes neither control nor coordination.
      </p>
      <h2>Evidence and uncertainty</h2>
      <p>
        Each relationship identifies its source, locator, attribution and
        methodology. Documented claims require a primary source. Reported
        claims, inferences, disputes and unknowns retain their labels. A source
        can be challenged.
      </p>
      <h2>Accounting boundaries</h2>
      <p>
        Gross transfers include each current transaction touching a campaign
        member once. External funding enters from outside the current membership
        boundary. Totals stay in original currencies. Undisclosed amounts are
        counted separately. A transfer through two members establishes no claim
        about the origin of particular funds.
      </p>
      <h2>Dataset coverage</h2>
      {demo ? (
        <p>
          Synthetic records illustrate the research tools. No real-world
          findings appear in this mode.
        </p>
      ) : coverage.length ? (
        <ul className="results">
          {coverage.map((c) => (
            <li key={c.archive_sha256}>
              <strong>
                {c.source.toUpperCase()} · {c.period}
              </strong>
              <p>
                {c.selected_count} selected from {c.eligible_count} eligible
                organization-level records in {c.jurisdiction}.
              </p>
              <small>
                {c.sample_rule} · Imported {c.imported_at.toISOString()}
              </small>
            </li>
          ))}
        </ul>
      ) : (
        <p>No source imports have been recorded.</p>
      )}
      <p>
        Registration and filing-index records establish an organization’s
        presence in the source. Funding, outcomes and campaign participation
        require separate evidence.
      </p>
      <a href="https://github.com/endsandmeans/platform">
        Project source and methodology
      </a>
    </article>
  );
}
