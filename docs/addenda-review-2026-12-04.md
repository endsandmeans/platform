# Foundations, product definition and trust

Review of the December 4 feature branch against [Addendum 1](addenda/001-foundations-and-source-terms.md) and [Addendum 2](addenda/002-product-definition-trust-and-exposure.md). No founder decision is needed for bounded local research. Larger imports are blocked by measured reader failures and source-review requirements. A public release has separate gates. The [full founder register](#nothing-needed-yet) appears below.

## Baseline and audit

PR #1 merged at `b7ea65f` through the bounded synthetic network export. Subsequent branch work added committee transfers, exact identifier search and entity ledgers. Addendum 1 was present when Addendum 2 arrived at `34ee071`. Only foundation item 5.1 had been implemented, at `a194db3`. The new prepared level revised that implementation at `03cabd9`. The repository preserves its original Addendum 1 with the requested supersession note. The separately revised working copy of Addendum 1 also reflects the new terms and decision timing. The committed Addendum 2 matches the supplied file byte for byte.

| Component at baseline | Conflict or existing behavior | Revision and evidence |
| --- | --- | --- |
| Source manifests, register and transfer importers, local and deployment readers | Free-text rights, followed by a blanket founder-review hold | Migrations 014–018 and the [two terms records](data-sources.md#source-review-packet) enforce scopes through ingestion, display, search and download. Tests cover missing terms, drift, bounded local use and a denied larger sample. |
| Homepage, campaign profiles and fixtures | Featured campaigns ranked by membership. A campaign-shaped entity could appear without a declaration. | Ranked anchors, explicit declaration citations and fictional declared campaigns. A reader with zero declared campaigns can discover records. See [homepage](../apps/web/app/page.tsx), [declaration fixture](../tests/fixtures/declared_campaigns.sql) and [browser cases](../tests/e2e/atlas.spec.mjs). |
| Campaign accounting | Totals depended on campaign membership. | Migrations 019–021 compute over explicit boundary members. Campaign totals use that same financial basis. Generated comparisons cover amendments, self-transfers, unknown amounts and original currencies. |
| Objectives, outcomes, beneficiaries and relationship types | Entity and predicate names alone supplied no source rule. Control and coordination existed in the vocabulary. | Migrations 022–024 enforce publisher fields, official dated events, explicit source statements and permitted relationship paths. No connector derives control or coordination. Both predicates had zero rows at inspection. [Objective tests](../tests/test_objectives.py) · [Outcome tests](../tests/test_outcomes.py) · [Relationship tests](../tests/test_data.py). |
| Entity names, place and financial dates | In-place names, text places and forced day precision | Migrations 025–037 retain cited identity revisions, dated geographic references, distinct geographic roles and source precision. Existing records and synthetic examples migrate forward. Search and source links explain prior names. |
| Publication and resolution | Boolean review flags, no reversible withdrawal or evidenced identity decision | Migrations 038–046 derive visibility from decisions, preserve private history and redirect resolved profiles. Withdrawal is exercised through search, totals, graph, links and download. |
| Statements, metrics, versions, formatting and reader access | Free-text claims, scattered formulas, implicit SQL contract and inconsistent presentation | Migrations 047–056 and the [UI ownership registry](ui-governance.md) cover structured wording, release marks, metrics, SQL v1, exact formatting and the people policy. The graph renderer now uses the reviewed dependency set. |
| Import accounting and publisher controls | Parser output had no separately retained control comparison | Migration 057 and both ingest paths store and surface scoped comparisons. An altered synthetic amount marks affected totals, including their ledger, and changing it back clears the warning. [HTTP regression](../tests/reconciliation_flow.py). |
| Relationship dates and shared views | A dated filing could look current. URLs and printouts could omit the data edition and evidence limits. | Migrations 058–059 expose source precision and age. Page entry, links, graph, print and synthetic export now carry their context. A stale edition cannot redisplay withdrawn data. [Sharing method](methodology.md#sharing-a-view). |
| Computation, sample scale, dependency checks and operations | Custom SQL assembly, unmeasured scale, incomplete checks on dependencies and committed research artifacts | Transactional COPY, maintained driver, million-transfer measurements, computation and license checks, and a staged/history artifact gate. [Volume evidence](operations/volume-test.md) · [Dependency inventory](operations/dependency-review.md) · [Artifact procedure](operations/repository-artifacts.md). |
| Operating documentation and ownership | Conflicting review timing, incomplete founder-action and account-recovery instructions | One trigger-ordered register, continuity instructions, CODEOWNERS, source-selection assessments, cost model and explicit launch gates. Private account actions and human decisions remain open. |

Existing migration files retain their checksums. Each change to applied schema or data uses a successor migration. The [working plan](implementation-plan.md#audit-and-resumable-sequence) records all sixteen Addendum 1 checkpoints, affected components and acceptance evidence. The following are the concrete results of the integrated work.

## Foundation checkpoints

| Addendum 1 | Revision | Verification |
| --- | --- | --- |
| 5.1 · Terms | Prepared FEC and IRS policies, source eligibility and attribution, persistent drift holds, human-review command | Exercised denied and permitted reads, export, missing terms, drift, replay and sample cap. [Terms and command](data-sources.md#source-review-packet). |
| 5.2 · Attributes | Cited entity names and kinds, versioned aliases and source fields | Original and updated fields resolve to their respective sources. Replaying an unchanged import preserves history. |
| 5.3 · Geography | Versioned places with time-aware names and boundaries. Migrated text associations and preserved legacy filter links. | Ambiguous names, geographic roles, bounds and old filters are exercised. |
| 5.4 · Dates | Source, transfer, period and reference precision survive import, storage and display | Day, month, year, unknown, overlap and out-of-range cases run through database and HTTP paths. |
| 5.5 · Reviews | Append-only decisions and rule provenance replace publication based on a frozen boolean | A later hold survives replay. Missing decisions and a held name reach dependent edges. |
| 5.6 · Suppression | An evidenced withholding or release changes every public projection while preserving private history | Actual HTML, graph, search, totals, old links, synthetic JSON and restoration checked. |
| 5.7 · Resolution | Exact namespace/value and two cited observations support reversible merge decisions | Negative name-only cases, canonical redirects, self-transfer deduplication and a split verified. |
| 5.8 · Statements | Shared, versioned claim templates render structured fields for display, search and export | Fields containing punctuation and literal placeholder-like text retain their exact meaning. Handwritten statement insertion fails. |
| 5.9 · Bulk imports and volume | Transactional staging and COPY, deterministic admission, million-transfer generator and HTTP budgets | Repeated import and rollback passed. All four scale routes failed after two tuning trials. [Measurements and proposal](#scale-and-reproducibility). |
| 5.10 · Database tooling | Psycopg handles writes and COPY. A serialized, transactional migration ledger preserves previously recorded checksums. | Failed batches roll back both schema and ledger. Fresh setup, drift rejection and replay passed. [Tool evaluation](decisions/2026-12-04-database-tooling.md). |
| 5.11 · Data stamp | A consistent reader snapshot binds citations, release, credits and figures. Download rechecks the release after assembly. | A concurrent withdrawal invalidates stale shares. Reader isolation, identical replay and changed inputs checked. |
| 5.12 · Metrics | One registry traces formulas, inclusion rules, ordering, version and ledger | 39 definitions checked. Counts and amounts open their scoped records and method. |
| 5.13 · Public SQL v1 | Catalog inventory and grants define the named reader interface | Fresh database compared with the checked-in contract. Application queries and both roles exercised. [v1 contract](public-data-contract.md). |
| 5.14 · Formatting | Centralized UTC and partial dates, numbers and exact original-currency displays | Two locales, large signed decimals, unknowns, day boundaries and direct formatter use checked. |
| 5.15 · People | Publication requires cited public capacity and eligible supporting evidence. Source adapters minimize organization inputs. | Fictional person, withdrawn source and incident paths disappear where required. People and person-specific sources stay out of downloads. [Policy and correction path](privacy.md#people-and-institutional-capacity). |
| 5.16 · Dependency licenses and vulnerability alerts | New CI gate checks the lock, embedded components and pins. Default-branch workflows configure advisory checks and dependency updates. | Reviewed Dagre and visx replaced the earlier bundled renderer. Negative license fixtures and release-specific vulnerability checks passed locally. Hosted alert delivery is unverified. |

## Product, trust, exposure and strategy

| Addendum 2 | What changed | Evidence and open work |
| --- | --- | --- |
| 4.1 · Discovery | Replaced campaign-first discovery with reproducible anchor rankings. Depth, period and place are visible and adjustable. Financial ledgers accept the selected boundary. | Desktop and mobile cases change the ranking or scope, open the network and reconcile to its basis. A source-declared campaign remains independently reachable. |
| 4.2 · Objectives | Exact source words and publisher codes with their definitions are the only allowed forms. Missing and explicitly undisclosed entries differ. | Source-field negatives, literal search and citation navigation. Real objective sources await the decision below. |
| 4.3 · Outcomes | Official events appear on timelines. Source-classified beneficiary statements require explicit evidence. Timing notices accompany financial information. | Generic causal edges, unofficial origins and unsupported dates rejected. Mixed profiles and exact source locators exercised. |
| 4.4 · Computation | Versioned deterministic methods, registered publisher destinations and checks on dependencies, calls and redirects | Application and ingestion gates plus negative fixtures passed. Text recognition awaits its trigger. |
| 5.1 · Selection | Both publishers assessed against neutral criteria. Methods & coverage discloses what is included, excluded and less visible. | Both readers exercised. [Selection criteria](source-selection.md). |
| 5.2 · Controls | Compared input counts, retained claims and scoped itemized money. Zero tolerance for matched counts and exact source cents. | 29 committee transfers reconcile to USD 1,642,842.85. IRS index agrees at 728,719 rows. FEC registration archive and whole-filing limits are detailed below. |
| 5.3 · Age | Latest supporting source dates, original precision, historical comparison day and registered 730-day threshold appear in the shared relationship surfaces. | On December 4 the official reader returned 29 older, 30 uncertain at year precision and 30 undated relationships. Unknowns and warnings are textual. Source withdrawal and threshold boundaries tested. |
| 5.4 · Context | Canonical share URLs encode effective scope and reader edition. Captions preserve classifications, period and limitations in print. Metadata remains neutral. | Two viewport sizes, neutral social metadata, changed editions, reopened navigation, withdrawal and synthetic export tested. Graphic files and embeds are deferred. |
| 5.5 · Independent review | [Review packet](review/accounting-schema-and-claims.md) with diagram, worked examples, invariants, limitations and test owners. Added independent Decimal-oracle properties against the database. | Generated partition/amendment and split-payment checks passed. Private disclosure draft exists. Human accounting, schema and wording review remains outstanding. |
| 6.1 · Publisher exposure | Staged and historical Git object scan detects dumps, publisher formats and oversized data. | Synthetic traps in staged content and deleted commits were detected. Counsel, media liability insurance and entity decisions remain at the launch gate. |
| 6.2 · Continuity | Repository ownership and account recovery procedure documented. | GitHub reported zero CODEOWNERS errors. Effective ruleset inspection found no active rules for main. Classic protection and collaborator access inspection returned 403. Private controls require owner verification. |
| 6.3 · Cost | Combined measured sample and volume-fixture storage with publisher file sizes and counts. | Modeled 15.31–61.20 GiB relational, 4.21–4.80 GiB archives and USD 33.80–129.80/month under stated assumptions. Counted all 728,719 return files from 12 ZIP directories without opening returns. [Model and limitations](operations/cost-estimate.md). |
| 6.4 · Elections | Methodology applies the same rules throughout the election cycle. | Documentation and register checked. Candidate-publication and charitable-status advice require qualified counsel. |
| 7.1 · First user | Retained the audience-neutral foundation and deferred audience-specific design. | The audience choice and options document wait until both addenda and MVP acceptance are complete and the next phase needs a choice. |
| 7.2 · Existing projects | Compared five projects’ coverage, access, rights, overlap and possible role using official materials. | [Landscape review](landscape.md) records access dates and unverified terms. No outside-project data was acquired or integrated. |

## Provisional product decisions

| Default and decision record | Decide before |
| --- | --- |
| [Rank documented anchor networks](decisions/2026-12-04-network-discovery-default.md). Link count is the default, with eligible transfers as another registered ranking. | Any public deployment |
| [Quote exact objectives or show a publisher code](decisions/2026-12-04-objective-evidence.md). No inference or paraphrase. | Importing the first source carrying objective text or codes |
| [Show dated official outcomes and attributed beneficiaries](decisions/2026-12-04-outcome-evidence.md). No causal success metric. | Importing the first source carrying outcome events |
| [Use deterministic, reproducible computation](decisions/2026-12-04-computation-boundary.md). | Needing any method outside the allowed set, including text recognition |
| [Select sources by scope, terms and disclosure](decisions/2026-12-04-source-selection.md). | Choosing a third publisher |

The [terms decision](decisions/2026-12-04-source-terms-enforcement.md) explains the local government exception. The two records are prepared. Each saved terms URL, scope, restriction, credit and open question appears side by side in the [terms packet](data-sources.md#source-review-packet). At an applicable trigger, the owner can record a review with `.local/python/bin/python -m ingestion.source_terms approve fec --reviewer "Your full name"` or the same command with `irs`. Neither real manifest has received human approval. Options for contributor terms, people and name clearance wait for their triggers. Product copy and download branding are centrally owned.

## Scale and reproducibility

| Million-transfer route | Budget | Slowest baseline request |
| --- | ---: | ---: |
| Homepage | 3 s | 5.008 s |
| Entity profile | 2 s | 5.498 s |
| Exact organization search | 2 s | 5.010 s |
| Depth-two graph | 2 s | 5.011 s |

These are times to HTTP 500. Successful latency is unknown at this scale. Repeated eligibility and source joins exceeded PostgreSQL’s statement timeout. Endpoint joins and a covering review index also failed. The [proposed indexed publication projection](decisions/2026-12-04-published-record-access.md) must preserve withdrawals, amendments and rights in the same transaction. Approval is required before prototyping the larger change.

All 30 retained FEC registrations correspond to 30 stored registration assertions. The current archive differs from the pinned digest. A fresh machine needs the original file to reproduce that historical full-file count. The connector rejects the changed edition. The matching IRS index and FEC transfer sources were independently recounted. Of 30 sampled transfer candidates, 29 matched current items. The 28 whole-filing disbursement totals refer to broader populations and cannot validate a sampled transfer-class sum. Two historical FEC filing-image links previously returned 403; the verified itemized source link and document locator remain available. [Publisher receipts](data-sources.md#publisher-control-results).

## MVP and governance evidence

The operating path is to open the local atlas, choose a ranked network, change its scope, select a relationship, compare a transfer with its ledger, open its exact source locator and reopen the same edition from a shared link. Use demonstration mode for fictional campaigns, multi-hop paths and the local download. The official reader contains only the bounded, permitted sources.

| Specification §38 area | Evidence |
| --- | --- |
| Start without a domain, paid service or visitor account | Documented native setup, production build and anonymous access over loopback. The protected database writer is separate from both reader credentials. |
| Reproducible migrations and initial ingestion | Fresh disposable databases, checksums, replay and rollback. The publisher’s changed 2024 committee file limits independent historical replay as described above. |
| Discover without typing, search multiple types and change geography, category or dates | Ranking, search, sort and filter checks use real query results. The official reader works without a campaign. |
| Stable profiles, connected graph and financial paths | Resolve entity and campaign URLs, navigate edges and a two-transfer path, and reopen the matching ledger, reviewed claim and source version. |
| Trace facts, preserve unknowns and keep synthetic records distinct | Source/attribute provenance, review, suppression, separate reader grants, unknown money/dates and original-currency checks. |
| Desktop, mobile and automated verification | Production HTTP and headless tests exercise both viewport sizes, keyboard paths, citations and axe. Physical touch comfort, screen-reader announcements and interpretation of original documents still require human review. |
| Deterministic local processing and subject-neutral discovery | Registered computation checks, source-field selection and versioned ranking methods. No named subject determines selection or rank. |

PR #1 already supplied all nine UI-governance tasks: the profile template, ESLint and registry boundaries, maintained content primitives, named queries and copy, citation primitives, the graph decision, accessibility tests and the ownership documentation. This branch extended those owners to claims, structured attributes, formatting, release stamps, metrics, shared-view context and v1 SQL. The [ownership map](ui-governance.md) includes a lookup for each pointer type. The integrated gate checked 510 pointers and 39 metric definitions. A handoff correction added four caption pointers. The corrected caption identifies unrestricted evidence, the discovery ranking and admitted branch expansions. The existing mobile and desktop print and navigation tests now check these cases. `make test-ui` passed 514 pointers and 18 tests. `make DB=native test-http` passed the build, 74 headless cases and six HTTP flows.

## Documentation and verification

The [plan](implementation-plan.md#active-plan-under-addenda-1-and-2) contains the ordered checkpoints, original audits, per-item commands, failures and fixes. The [roadmap](../ROADMAP.md) contains the deferred items, founder decisions and pre-launch gates. [Specification](spec.md) §§7–8, 12, 15–17, 19–23, 29–32, 37–38 and 41 address discovery, evidence, source handling, computation, finance and delivery. [Methodology](methodology.md) covers discovery, objectives, events, dates, reconciliation, metric definitions and sharing. [AGENTS.md](../AGENTS.md) sets the registry, terms, decision and flag-ahead rules and remains below 32 KiB.

| Executed command | Observed result |
| --- | --- |
| `source .scratch/session-1/native.sh && make DB=native test` | Passed on PostgreSQL 16.16. The production build, two computation regressions, 18 UI tests, 53 Python/database tests, 74 headless tests and six HTTP workflows passed. Headless results were 18 official-reader, 54 demonstration and two unavailable-database cases. |
| `.local/python/bin/python -m tests.http_flow http://127.0.0.1:4381 --demo` | Passed against the refreshed persistent demonstration reader. |
| `.local/python/bin/python -m tests.http_flow http://127.0.0.1:4382 --expect-imports --expect-transfers` | Passed against the refreshed persistent official reader, including a transfer’s amount, source and item locator. |
| `make test-repository-artifacts` and `.local/python/bin/python -m scripts.check_repository_artifacts --history` | Staged index passed. At checkpoint `07997cb`, 1,086 distinct historical Git blobs passed. |
| `.scratch/session-1/scan/gitleaks git --redact --no-banner .` | No leaks reported across 53 reachable commits at `07997cb`. |
| `npm audit --cache .scratch/npm --audit-level=low` | Zero reported vulnerabilities. |
| `SSL_CERT_FILE=/etc/ssl/cert.pem .local/python/bin/python -m scripts.check_advisories` and `.local/python/bin/python -m pip --cache-dir .scratch/pip check` | Zero active advisories for seven Python pins. Installed requirements are consistent. |
| `cmp` of the supplied Addendum 2 and the committed document | Identical. Removing the supersession note from the repository’s Addendum 1 gives its original committed blob `0cde472a`. |

The hosted Compose run attached to PR #1 covers its earlier merge only. Docker is unavailable locally. Opening the successor PR and dispatching the workflow returned HTTP 403 for the GitHub integration. The feature branch is available for [a new PR into main](https://github.com/endsandmeans/platform/compare/main...feat/session-1-data-foundation?expand=1). Hosted checks on these changes, human review and launch approval are outstanding. No merge or public deployment was performed for this work.

## Raised in advance

| Requirement or risk | Trigger | First step |
| --- | --- | --- |
| A changed publisher archive can defeat independent reproduction of a historical release. | Before reviewing a replacement edition or expanding a source | Compare the original digest and available source fields, retain distinct receipts, and apply the archive decision in the roadmap. |
| Private sources or resolved identities can leak through cached totals even after the original record is withdrawn. | Before approving the proposed scale projection | Check the old and proposed reads in the same withdrawal transaction for every reader, including active shares and exports. |
| A publisher’s code license or historical API manual can be mistaken for current data rights. | Before choosing a third source or contacting a potential partner about data | Verify the publisher’s current source terms and intended redistribution scope. Several landscape entries retain explicit unknowns. |
| An old green workflow or a correctly parsed CODEOWNERS file can be mistaken for a protected current release. | Before treating hosted verification or access controls as satisfied | Match the check to the new PR head, inspect effective branch rules and have an owner confirm recovery and enforcement privately. |
| An exact historical edition can be unavailable even while a source is eligible today. | When a shared citation cannot be restored | Refuse to substitute later facts silently. The implemented status page offers an explicit link to the available edition. |

The financial reconciliation trigger fired on the first transaction import. The performance-proposal trigger fired on the million-transfer fixture. Cost estimation and independent-review preparation were due and are recorded above. Source expansion, a third publisher, real-person publication, first audience, outside contributions and public launch have separate triggers. The complete owner-action register follows as recorded on December 4.

---

# Nothing needed yet

The active work uses reversible defaults. No founder decision is needed now. The actions below remain open. A trigger is the last point at which the project can proceed without a decision. The current work uses bounded local government records and generated fixtures.

| Decide or act before | Action and reason | Default until then |
| --- | --- | --- |
| Expanding an official sample, importing a non-government source, public deployment or exporting its real records | Before sample expansion, review the [cost estimate](operations/cost-estimate.md) and the [reader projection proposal](decisions/2026-12-04-published-record-access.md) against the failed route budgets. Read the saved terms and record the applicable source review. Review the license, commercial-use limits and downstream rights. The command and source-specific scope are in the [terms packet](data-sources.md). Obtain qualified legal review at the separate legal gates. | Prepared government records are available only as bounded local samples. Real exports stay closed. |
| Choosing a third source | Confirm or change the [provisional selection criteria](source-selection.md) against the two existing assessments before naming a candidate publisher. | Use the two existing government publishers. |
| Ingesting a source with ambiguous terms or restrictions on redistribution or commercial use | Take qualified legal advice on the proposed use and record the scope privately before proceeding. The two prepared government samples use the bounded local exception described in Addendum 2. | No new restricted use. |
| First source of objective text or codes | Confirm how exact quotations and publisher codes may represent an objective. | Permit only those two sourced forms. |
| First source of outcome events | Confirm which official events may appear and how to present them near financing. | Record dated official events. Proximity shows timing alone. |
| Needing a method beyond the deterministic list, including scanned-document text recognition | Decide the computation boundary and any OCR review policy. | Rule-based parsing, exact and normalized matching, SQL, graph algorithms and classical statistics. |
| Publishing a real person or importing records principally about individuals | Approve a sourced public-capacity and correction policy, obtain required legal advice and decide export eligibility separately. | Strict capacity requirement, no private contact details or personal identifiers, and no people in bulk exports. |
| Publishing an individual contributor’s name, collecting a non-US source or publishing a person resident outside the US | Obtain qualified advice on the source, jurisdiction, permitted fields, corrections and rights before adding the record type. | Organization-only US samples. |
| Merging the first outside contribution | Decide on DCO sign-off, contributor agreement or neither. | Outside contributions remain unmerged. |
| Activating hosted dependency alerts on the default branch | In repository Settings → Advanced Security (or Code security), verify the dependency graph and enable Dependabot alerts. In personal notification settings choose security alert delivery. Verify the scheduled Dependency advisories workflow runs after merge. | Local license and advisory checks are available. Hosted alert delivery is unverified. |
| Granting another person access, creating a domain or hosting account, or deploying publicly, whichever comes first | Complete and verify the [account continuity procedure](#account-continuity-procedure). It covers organization 2FA, recovery, branch rules and the private account inventory. | Existing local and repository access only. |
| Registering a domain, commissioning brand assets or deploying publicly | Check the name for trademark and domain conflicts. | Branding stays centrally configurable. |
| Any public deployment | Confirm the network definition and provisional product rules, source-selection criteria and computation rules. Approve the unpublished development disclosure before release. Its working copy is stored privately at `.local/review/development-disclosure.md`. Arrange human accessibility review. Obtain qualified legal advice on candidate publication near elections and the implications of charitable status for the proposed publishing activity. Record the resulting publication constraints privately. | Computed networks, uniform methodology, unpublished development disclosure and local service. |
| Public deployment with real data | Arrange an independent human review of the [accounting, schema and claim-template packet](review/accounting-schema-and-claims.md). Record the exact reviewed commit, findings and disposition. Obtain legal advice on personal exposure, media liability insurance, entity formation or fiscal sponsorship, privacy and site terms, corrections and claim wording, including disputed and inferred relationships. Arrange legal review of each source’s terms. Establish a working private corrections and takedown contact. Confirm applicable controls, reconciliation and written launch approval. | No public deployment. |
| Public deployment with real data or accepting money | Decide on legal entity, fiscal sponsorship or, where permitted, a written decision to proceed without one. Obtain legal advice before accepting money. | No entity or sponsor assumed. No funds accepted. |
| Offering a public API, bulk exports or community submissions | Obtain qualified review of redistribution and the submission, correction and suppression process for the proposed scope. Clear the applicable gates in the roadmap. | Only the bounded local demonstration download is available. |
| Introducing donations or other funding | Choose the funding mechanism once a legal entity or sponsor exists. Obtain legal advice before accepting funds. | No fundraising. |
| Seeking charitable status | With qualified counsel, revisit candidate-related publication and any limits charitable status would impose. Record the decision before filing or relying on that status. | Uniform methodology and no charitable status assumed. |
| Choosing the next feature phase after both addenda and MVP acceptance | Talk to prospective users and choose the first audience from what the working system supports. | Audience-neutral foundation. The first-user options document waits for this trigger. |

## Account continuity procedure

**Trigger** — Before granting another person access, creating a domain or hosting account, or deploying publicly, whichever comes first. These steps require an organization or account owner. Record completion and recovery locations privately.

1. In GitHub personal **Settings → Password and authentication**, enable 2FA and a second independent method. Open the recovery-codes control and download or print the current codes. Store the copy in a secure location accessible without the primary device and verify that it can be retrieved. Generating a replacement set invalidates the old set. [Account recovery](https://docs.github.com/en/authentication/securing-your-account-with-two-factor-authentication-2fa/configuring-two-factor-authentication-recovery-methods).
2. In the organization’s **Settings → Authentication security**, review the member and outside-collaborator impact, select the requirement for organization-wide 2FA, save and confirm. Reopen the setting and verify enforcement. [Organization 2FA](https://docs.github.com/en/organizations/keeping-your-organization-secure/managing-two-factor-authentication-for-your-organization/requiring-two-factor-authentication-in-your-organization).
3. Choose the continuity route. For an authorized second owner, first verify their own 2FA. In organization **People**, select the member, use **Change role**, choose **Owner** and confirm. Verify their independent access. With a single owner, instead document the recovery sequence, off-device backup factor and how the owner can regain private inventory access. Test that route and record the remaining risk if the owner becomes permanently unavailable. [Organization ownership](https://docs.github.com/en/organizations/managing-peoples-access-to-your-organization-with-roles/maintaining-ownership-continuity-for-your-organization).
4. In repository **Settings → Rulesets**, select **New ruleset → New branch ruleset**. Target the default branch `main`, select **Active**, require a pull request before merging and require status checks. Add the GitHub Actions job `verify` from **Research atlas checks** after an eligible run has posted it. Save and inspect the effective rules on `main` and the next PR. A sole maintainer cannot approve their own PR. Requiring a second approval needs another eligible reviewer. [Branch rulesets](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/creating-rulesets-for-a-repository).
5. In a private secure store, inventory existing accounts, owner roles, backup factors, recovery paths, secret-store references, rotation dates and dependencies. Verify the recovery copy is reachable without the primary machine. Update the inventory when ownership changes or a domain, DNS, hosting or billing account is added. Follow the [recovery procedure](operations/continuity.md).
