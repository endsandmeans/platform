# Ends & Means

See how influence works. Ends & Means is an open-source site that makes it easy for everyone to see the ways seemingly disconnected organizations create influence everywhere, from politics to philanthropy. It aggregates, organizes and connects publicly available records, and every connection links to its evidence.

## Run locally

Install Node 24.23.0, npm 11.9.0, Python 3.13.13, Make and Docker Compose v2. From the repository root:

```sh
make setup
make demo
```

Setup installs the pinned database driver into `.local/python`. Make targets use that environment. For direct Python commands, activate it with `source .local/python/bin/activate`. See the [database tooling decision](docs/decisions/2026-12-04-database-tooling.md).

Demo records use labels such as **Donor A**, **Committee B**, **Candidate A** and **Expenditure Filing 1**. A filing keeps its label across versions. If a local database already contains the earlier fixture names, run setup and demo against a fresh database to see the new labels. Keep the existing database if it contains any records you want to retain.

Start on the homepage to find a race, follow the two payments in a documented chain, or open a pattern count to inspect its organizations and filings. **Show the records** opens the research register with its existing filters, network, directory and ledgers. Saved research links still open that view. The official reader keeps the public examples on the synthetic reader until the source and publication gates clear.

Open **Methods & coverage → Mechanisms in the filings** to read the versioned explainers and follow their source references.

In the synthetic reader, choose **Find your race**, select Vermont (VT) and district 00, then open the House contest. Follow a spender’s receipts, compare the filed positions or open a spending line to see its source. The [race volume check](docs/operations/volume-test.md#synthetic-contest-pages) verifies spending, receipt shares and filing links with the published index invalidated.

Open the [synthetic funding tree](http://127.0.0.1:3000/funding-tree/00000000-0000-0000-0000-000000004651) to expand smaller transfers, follow cited payment purposes, and inspect the receipt and outgoing ledgers for each percentage. The [funding-tree volume check](docs/operations/volume-test.md#synthetic-funding-tree) times the first page, follows the original filing locator and repeats the citation check before, during and after a replacement edition builds following a withdrawal.

To read a synthetic chain now, open the [two-transfer demonstration](http://127.0.0.1:3000/network?focus=00000000-0000-0000-0000-000000000001&depth=2&category=funds&traceTo=00000000-0000-0000-0000-000000000003&traceMode=outgoing-transfers#network-path) in demonstration mode. Open a name to reach its filed attribute, or a payment amount or period to reach the corresponding transfer locator. Each sentence links to its versioned method.

In the synthetic reader, [open the April 1 transfer view](http://127.0.0.1:3000/network?focus=00000000-0000-0000-0000-000000000002&from=2025-04-01&to=2025-04-01). Read the focus marker in the relationship table, follow a code to its filing field, or open the count to inspect all five transfers. See the [focus method](docs/methodology.md) for eligibility and missing codes.

For the working evidence-layer demonstration, open <http://127.0.0.1:3000>. Choose a ranked network, change its metric or depth, then follow its financial total to the contributing records. Source-declared campaigns are available through search and the entity directory. Search for “Organization 11” to follow a historical name to its source field. Search the demonstration for “tidal archive” to open a verbatim objective and its source entry. Geographic filters display a reference code and keep the place ID in shared links. The Organization 1 demonstration profile has a dated official event timeline and a separately attributed beneficiary statement. Every demonstration page is labeled synthetic. Use **Share this view** or copy the address to preserve the filters, comparison day and data edition. An unavailable edition offers a link to the available one. Stop the server with Ctrl-C.

In demonstration mode, open the [shared filing comparison](http://127.0.0.1:3000/network?focus=00000000-0000-0000-0000-000000004651&inspect=claim.00000000-0000-0000-0000-0000000046b5). Select a contributor amount and follow its source to the numbered filing line. The two committees share two contributor groups. The percentage uses the full itemized contributions to each committee in that currency.

A [synthetic committee profile](http://127.0.0.1:3000/entity/00000000-0000-0000-0000-000000004651) shows its documented mechanisms in the attribute table. Read the threshold and the count of qualifying organizations, then open a label for its versioned method or a source marker for the filing. The paired fictional committees in the HTTP test fixture also report pass-through spending. See the [pattern definitions](docs/methodology.md#documented-mechanisms).

Each ranking, calculated figure and ordered record list links to its method. Use `npm run ui:where -- metric.gross_known` to locate a metric definition and its calculation owners.

Use `npm run ui:where -- claim-template.relationship.funds` to locate the wording shared by search, evidence and the synthetic export.

Run `make dev` for the local public reader. Prepared official FEC and IRS terms permit up to 30 candidates per pinned local sample. The dedicated local reader can inspect these records. The footer, coverage section and each citation display the same data version. The synthetic network download includes it. Open a relationship’s evidence page to inspect its publication review. Open a filing relationship and its source to see the reported submission year and tax-period ending month. A date filter includes records whose reported period overlaps the selected dates. The generic deployment reader and real-data export route remain closed. Use `make demo` for the working investigation, search and transfer-ledger examples.

Each relationship’s **Last documented** label dates its supporting sources at the precision they supply. Older records have a text label in the drawing, table and evidence page. [Age and unknown dates](docs/methodology.md#last-documented-and-older-records).

Open **Methods & coverage → Publisher checks** to inspect each import’s count and amount comparisons. A failed check is marked on affected totals. [Results and limits for the current samples](docs/data-sources.md#publisher-control-results).

The [provisional source-selection criteria](docs/source-selection.md) and **Methods & coverage** explain which activity is visible and where disclosure is weaker. The [source terms packet](docs/data-sources.md) lists the FEC and IRS review records, restrictions, approval command and drift check. Founder review and qualified legal review are distinct decisions. The public API and real-data downloads are closed until the [pre-launch gate](ROADMAP.md#pre-launch-gate).

Setup creates a local .env, private logins, a Compose volume and the database on 127.0.0.1:55432. Set EM_DB_PORT in the shell for a different database port and PORT for the web port. Run make stop to stop the database. Do not commit generated credentials.

### Native PostgreSQL alternative

Use a dedicated PostgreSQL 16.16 cluster. Keep its data directory on private storage outside temporary and scratch directories. A retained publisher edition may be unavailable for a fresh download. Set PGHOST, PGPORT, PGDATABASE and PGUSER for the local database owner. The database must already exist and the setup user needs role creation and database ownership. Tests also need permission to create disposable databases. The web uses a separate generated login. Configure scram-sha-256 authentication for the reader groups when using a Unix socket with peer authentication for the owner.

```sh
make DB=native setup
make DB=native demo
# In a separate terminal, with the same database settings:
make DB=native test
```

Use DB=native on import-fec, import-irs and dev too. The mode-specific web process receives its own reader credential. Run one development server per checkout. Production builds can serve both modes on separate ports.

## Verification and contribution

Install the pinned headless browser with `npx playwright install chromium --only-shell` (add `--with-deps` on a fresh Linux runner). Desktop and mobile Playwright/axe checks run against the built app.

`make test` runs integration tests on a disposable database, builds the web app, loads labeled synthetic fixtures and exercises actual HTTP navigation with both database readers. `make test-data` runs the database and connector checks alone. CI uses the same Compose entry points, npm dependency auditing and secret scanning. The [dependency review](docs/operations/dependency-review.md) covers the npm lock, Python pins, bundled libraries and verification of the hosted advisory scan. A live source refresh belongs to an explicit import, outside ordinary CI.

The [contribution policy](CONTRIBUTING.md) covers outside changes and evidence corrections. Use feature branches, keep schema changes in numbered SQL migrations, provide regression evidence and update the implementation plan. Exact organization identifiers create reviewable candidates. A recorded merge redirects the earlier profile and a split restores it. [Match decision procedure](docs/architecture.md#reviewing-an-exact-identifier-match). The [suppression and release procedure](docs/privacy.md#withholding-and-releasing-a-record) covers withdrawal from search, graphs, financial totals and downloads.

## Project records

Select a transfer amount in the explorer diagram to open its inspector. Follow the source marker beside the filing details to see the record locator. The inspector also compares the payer and recipient in the same rows. Select a cited attribute to sort comparable organizations by that one field. On an organization profile, choose a day under **What was on file** to compare its dated filings with the current record.

The [explorer and disclosure checkpoints](docs/implementation-plan.md#explorer-and-disclosure) track Addendum 4. After building the web app, run `EM_DB_BACKEND=native .local/python/bin/python -m tests.paired_flow` with the native database settings above to exercise the paired cases. Edit the [specification data](docs/spec.json), then run `node scripts/spec.mjs render` and `make test-spec`.

* [UI ownership and change map](docs/ui-governance.md) · [Design system](docs/ui-governance.md#design-system) · `npm run ui:where -- filter-geographic-role` locates a named control.
* [Implementation plan and checkpoint evidence](docs/implementation-plan.md) · [Public and private repository rules](docs/operations/repository-split.md)
* [Roadmap and limitations](ROADMAP.md)
* [Architecture and local recovery](docs/architecture.md) · [Stack decision](docs/decisions/2026-12-03-local-research-stack.md)
* [Evidence and accounting methodology](docs/methodology.md) · [Source privacy](docs/privacy.md)
* [Permanent specification](docs/spec.md) · [Development principles](AGENTS.md)

The software is licensed under [AGPL-3.0](LICENSE). Source data retains its own conditions.

In the network explorer, choose **Where did the money go?** or **Who funded this?**. Select an organization or transfer in the diagram or the detail panel. The selection URL keeps the filters and depth. The panel links to evidence and shows amounts sent and received among the displayed records, separately by currency. On a narrow screen, the records appear before the optional diagram. Reopen any breadcrumb to return to that organization, or find a name currently drawn using the detail panel. Open a smaller-transfers row to see each filing line and amount, or draw those lines individually.

To expand a single branch, inspect an entity and choose **Expand this entity’s connections**. The branch list lets you load another page or collapse the branch. Reloading the URL restores admitted branches under the same reader and filters.

Choose **Trace a path**, a target and a direction to inspect the shortest matching path in the current network table. The graph highlights the same ordered assertions shown in the cited step list. Transfer paths retain the reported amounts and currencies, including undisclosed amounts.

The demonstration network page can download its filtered table and citations as JSON. The HTTP contract is documented in [Network export v1](docs/network-export.md).

Run `make test-computation` to check registered product methods, runtime dependencies, model service calls and publisher destinations.

`make test` includes the performance and integrity gates. Run `make test-perf` or `make DB=native test-perf` for the five production route statement budgets and the smaller synthetic volume timings. Ingestion replay and Python loop checks run in `make test-data`. The publication checks in `make test-http` verify that each reader snapshot performs one edition lookup and that new snapshots reflect withdrawals. See the [performance and integrity audit](docs/operations/perf-integrity-audit.md) for measured baselines and exceptions.

Run the [million-transfer benchmark](docs/operations/volume-test.md) with `make test-volume`. To build the indexed publication prototype in a disposable database, time the same four routes and verify a withdrawal against every cited transfer, run `make test-volume-projection` (or `make DB=native test-volume-projection` on the native cluster). Normal setup uses the existing v1 reader. See the [prototype decision](docs/decisions/2026-12-04-published-record-access.md) before expanding imports.

On a prepared synthetic million-transfer database, run `.local/python/bin/python -m scripts.volume homepage` to verify the homepage's chain ranking, filing citations and pattern counts before, during and after a publication rebuild. [Homepage benchmark](docs/operations/volume-test.md#synthetic-public-homepage).

The [homepage stress fixture](docs/operations/volume-test.md#sparse-chains-and-qualifying-pattern-populations) verifies sparse chain citations, all five counts, and the first cited ledger page for 9,999 qualifying committees.

The [mixed-method fixture](docs/operations/volume-test.md#live-mixed-pattern-counts-and-ledger) verifies all five live pattern counts, the first two committee ledger pages and the coded filing locator through withdrawal and release on one million synthetic transfers.

Run `.local/python/bin/python -m scripts.volume_homepage_overlap` on the prepared mixed-method fixture and a production build to verify cold homepage and formation ledger reads at the same time during publication. See the [overlap check](docs/operations/volume-test.md#cold-homepage-and-formation-ledger-during-publication).

The [committee-spender race check](docs/operations/volume-test.md#committee-spender-race-check) covers independent receipt and label deadlines, exact spending totals and cited receipts on a mixed million-transfer fixture. The [entity-redirect plan correction](docs/operations/volume-test.md#stable-entity-redirect-planning) addresses the live race label cancellations reproduced with isolated and overlapping readers. The [rebuild comparison](docs/operations/volume-test.md#race-reads-during-publication) verified the live results during withdrawal and release and retimed the compiled race against the three-second budget.

The [shared registration check](docs/operations/volume-test.md#shared-pattern-registration-scope) repeats those controls when the pattern reader reuses its admitted organizations.

The [mixed edition compiler](docs/operations/volume-test.md#compiler-pattern-evidence-batches) reads the qualifying population once and verifies each evidence batch before publishing it.

The [published ledger check](docs/operations/volume-test.md#published-pattern-ledgers) follows all five homepage pattern links and reconciles their filing evidence against the current edition.
Run `.local/python/bin/python -m scripts.volume homepage-mixed-published --verify-profiles` to follow three ledger entries into their organization profiles. The [profile volume check](docs/operations/volume-test.md#organization-profiles-from-published-ledgers) records exact filing links, compiled relationship and disclosure inputs, and live requests during a rebuild. The [organization overview check](docs/operations/volume-test.md#compiled-organization-overviews) covers redirects, filed events and source rights. The [source check](docs/operations/volume-test.md#compiler-temporary-storage-and-source-metadata) covers coverage dates, attribution pointers and peak disk use.

The [concurrent cold request check](docs/operations/volume-test.md#concurrent-cold-edition-checks) records publication-version calculation counts and checks edition isolation during withdrawal.

The [committee receipt trace check](docs/operations/volume-test.md#compiled-committee-receipt-traces) reconciles each hop to its filings, including a filtered explorer and a withdrawn receipt.
The [live trace check](docs/operations/volume-test.md#live-committee-receipt-traces-during-republication) verifies the current totals and filing locators while a withdrawal and release overlap a rebuild.
The [live filing check](docs/operations/volume-test.md#bounded-live-filing-reads) follows a beneficiary citation to its original filing clocks and compares dated transfer totals and locators.
The [live peer comparison check](docs/operations/volume-test.md#live-peer-comparisons-and-event-reads) verifies comparison values, event citations and the timing of individual and simultaneous profile requests.
The [shared transfer population check](docs/operations/volume-test.md#shared-live-profile-transfer-population) verifies the profile comparison and diagram against the existing filing evidence and withdrawal controls.
The [focus-code lookup check](docs/operations/volume-test.md#focus-code-lookup-on-synthetic-profiles) verifies the faster uncoded path and follows the original filing links on a coded fixture.
The [shared profile attribute check](docs/operations/volume-test.md#shared-profile-attributes-and-filing-clocks) verifies dated filing inputs, withdrawal and release, and concurrent profile times.

The [compiled beneficiary check](docs/operations/volume-test.md#compiled-profile-beneficiary-statements) compares the filed statements, dates and source anchors with the live reader and records the million-transfer empty-profile behavior.

The [compiled subscription check](docs/operations/volume-test.md#compiled-profile-subscription-eligibility) verifies the profile link through receipt invalidation, rights changes and organization withdrawal.

The [live evidence check](docs/operations/volume-test.md#live-evidence-from-a-selected-claim) opens the original cited filing without a current receipt and verifies the exact amount, parties and locator.

The [edition receipt check](docs/operations/volume-test.md#cold-synthetic-edition-from-the-publication-receipt) covers the synthetic reader's cold edition lookup and the canonical fallback.

The incremental F2 experiment is paused before implementation. The [session handoff](docs/implementation-plan.md#f2-incremental-publication-experiment) records the verified baseline, fixture cleanup and the first unfinished checkpoint.

The web reader uses [public data contract v1](docs/public-data-contract.md). Its inventory records PostgreSQL view columns, function signatures and return types.

Use `npm run ui:where -- format.currency` for monetary display and `format.period` for partial dates. The same formatter serves research pages, tables and metrics.

A synthetic person profile requires a cited institutional role. Downloads exclude people and their incident relationships. The [people policy](docs/privacy.md#people-and-institutional-capacity) documents correction and withdrawal.

### Local filing subscriptions

Run `make DB=native watch-feeds` after changing the synthetic edition. `make DB=native demo` also builds the current edition before starting the reader. Open a synthetic organization profile and use **Subscribe to this organization’s filings**, or save the subscription from the explorer’s filters. A source that assigns a filing to a contest links to that contest’s subscription. Paste the link into a feed reader that can reach the loopback server. The [volume report](docs/operations/volume-test.md#explorer-subscription-routes) records the verified organization, contest and saved-filter budgets.

The compiler writes private artifacts under `.local/watch/` for the local demo. A committed input change invalidates the old files immediately. Until the next successful build, the endpoint returns HTTP 503 with a retry interval. The official reader has no subscription endpoint.
