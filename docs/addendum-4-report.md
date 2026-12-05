# Addendum 4 verification

The explorer and disclosure work began on `design/civic-ledger-redesign` at `3611832`. The specification JSON, its renderer, the Make target and the revised standing instructions were present. The initial specification and private companion checks passed. [Implementation plan](implementation-plan.md#explorer-and-disclosure)

## Initial audit

| Existing surface | Initial gap | Checkpoint |
| --- | --- | --- |
| Explorer and evidence panel | The trace preceded the graph and controls occupied separate cards. | 4.1 retained the evidence URLs and accessible table while consolidating the controls. |
| Graph marks | Funding edges had a single width. | 4.3 added independent currency steps, a printed amount and a distinct undisclosed mark. |
| Intake and privacy | The official importers dropped private fields and there was no way to compare participants. | 4.6 added a minimized synthetic intake with keyed matching and retained both official allowlists. |
| Synthetic reader | Existing chains lacked scheduled dates, registration infrastructure and paired disclosure histories. | 4.5–4.6 cover individual cases. 4.9 replicates the structures across two causes and includes two long-standing controls. |
| Badges and explanations | The graph and strip lacked common threshold methods and filing links. | 4.7 uses one calculation for all subjects. |
| Election timing | The alert rule left reader-initiated subscriptions ambiguous. | The race-scope decision limits timing statements to sourced facts and retains uniform treatment. |
| Volume fixture | Its budgets covered four research routes. | 4.8 adds separate subscription measurements and reconciles a filtered result to the original filings. |

## Checkpoints

| Checkpoint and commit | Reader path and revisions | Permanent specification | Verification |
| --- | --- | --- | --- |
| 4.1 · `6c06342` | Choose either direction, open the docked panel, reload the selection and follow its source. Unknown and zero amounts remain distinct. | `s13`, `s14` | 156 production browser cases. Separate axe, overflow, no-script and print checks. |
| 4.2 · `4369a5f` | Return through the breadcrumb, refocus a named organization and expand a branch to the second order. Existing three-step directed traces remain available. | `s13` | 160 browser cases. Alternate and broken paths, drawing limits, keyboard focus and reload. |
| 4.3 · `cfcdbfe` | Read the original-currency amount on an edge, expand smaller transfers and follow a purpose to its own filing line. | `s13` | 164 browser cases. USD and EUR steps, an undisclosed amount and withdrawal of the cited filing. |
| 4.4 · `59814cc` | Select a transfer to compare the two organizations. Trace each recipient’s own receipt shares, open the evidence and sort on a single attribute. | `s13`, `s14` | 168 browser cases. Peer distribution, below-threshold groups, aligned rows and a truncated trace with its full denominator. |
| 4.5 · `6686914` | Choose a day on a profile and compare its filing history with the current record. Open the later disclosure and inspect the separate filing and publication clocks. | `s14`, `s18`. Supplement §15. | 172 browser cases. Unknown and partial timestamps, late disclosures, amendments, withdrawal and source locators. |
| 4.6 · `57d827e` | Open a shared item or contributor count. Check its committee list and overall prevalence, then follow the amounts to numbered lines. | `s13`, `s14`, `s20` and the intake rules. Supplements §13–14. | 176 browser cases. Exact normalized matching and key separation, replay, withdrawal, alias namespaces and private-field canaries in the database, CLI, HTTP and export. |
| 4.7 · `70f21a7` | Select a badge on a node or profile for its measured value, threshold, explainer and cited filing. | `s13`, `s14`, `s32`. Supplement §16. | 180 browser cases. Formation and election-day boundaries, separate currencies, incomplete receipts, withdrawals and cycles. |
| 4.8 · `96e3927` | Subscribe from a filtered view, profile or contest and follow a filing link. The feed builder reconciles scope, rights, filing editions and withdrawal before serving a saved page. | `s32`, `s14`. Supplement §17. | 184 production browser cases. HTTP tests for cold, conditional, stale and rebuilt feeds, peer limits, excluded records and restricted exports. Four feed budgets on the exact million-transfer fixture. |
| 4.9 · paired acceptance | Open both profiles on the election date, compare the current filings, follow a source and inspect the same labels on the graph, in search and in the feed. A common vendor with 204 committees exposed repeated filing scans on profile and network reads. Fixed query plans preserve the reader role and five-second SQL limit. | `s13`, `s14`, `s34`. | The independent database and production HTTP checks cover two causes, six profiles, six conditional feeds, cited filing pages, two graphs, filtered and unfiltered searches for both subjects, and both long-standing controls. |


## Decisions in force

| Parameter | Provisional value | Review |
| --- | --- | --- |
| Funding line width and grouping | Three discrete terciles per original currency using absolute known amounts. Group flows below 2% of the same payer’s gross outflow in that currency. | Before public deployment. [Funding line thickness](decisions/2026-12-05-currency-line-thickness.md) |
| Distribution size | Five known observations in the same type, jurisdiction, scope, period and unit. | Before public deployment. [Pairwise attributes](decisions/2026-12-05-pairwise-attributes.md) |
| Mechanism thresholds | Formation within 30 days inclusive, first donor disclosure at least one day after an election, at least 80% from one source in the same currency, and a three-step chain ending at a filed expenditure. | Before public deployment. [Mechanism thresholds](decisions/2026-12-05-mechanism-thresholds.md) |

## Specification notes

The private companion was available locally. The renderer validated the public references and private locations. Public node references are listed below.

| Supplement | Public node IDs |
| --- | --- |
| §12 | `s14`, `s32` |
| §13 | `s14`, `s29` |
| §14 | `s14`, `s17.ingestion-scope` |
| §15 | `s14` |
| §16 | `s13`, `s14`, `s32` |
| §17 | `s17.ingestion-architecture` |

## Raised in advance

| Requirement or risk | Trigger | First step |
| --- | --- | --- |
| Private matching across a key change | Before rotating the contributor matching key | Record the new key version. Keep groups from different key versions distinct. |
| Data and export rights can change between feed builds | Before handing an edition file to a reader | Check the database instance and transaction snapshot before every response, including a 304. Recompile after withdrawal. |
| Compiling a full edition can exhaust a shared database host | Before raising the input volume | Measure compiler storage and temporary files separately, enforce the temporary-file ceiling and reconcile the original corpus counts. |
| A scheduled date needs an authoritative calendar and rights for the proposed use | Before public deployment of disclosure timing | Present each proposed feed’s terms for review and verify the source schedule before enabling a connector. |

The second machine-readable format triggered the FollowTheMoney comparison. The decision records why amendments and withdrawals need separate round-trip checks before a data-interchange mapping can be adopted. [Atom format decision](decisions/2026-12-05-watch-format.md)

The selection-context proposal is attached to checkpoints 4.1–4.4 of the public-layer addendum. Its roadmap row does not give explorer checkpoints the same scope. Public-layer focus comparison, pattern badges and the funding tree are still listed as separate deliverables. [Public-layer trigger](addenda/003-public-layer.md)

## Verification and remaining coverage

| Command or measurement | Observed result |
| --- | --- |
| `node scripts/spec.mjs render` and `make test-spec` | The JSON rendered to Markdown, the private companion references resolved, and the spec-change checks passed. |
| `source .local/native-review/environment.sh && make DB=native test` | At checkpoint 4.9, 25 UI tests, 74 database and Python tests, all 184 production browser cases (36 official, 144 synthetic, four unavailable) and the paired HTTP acceptance workflow passed. |
| `EM_DB_BACKEND=native .local/python/bin/python -m tests.paired_flow` with the configured native connection | Both subjects returned the same four ordered labels. Each nested committee received 100% from its direct funder. Each long-standing control returned zero labels. Filing links resolved through the production reader. |
| `make test-repository-artifacts` | Executed against the staged index before each implementation commit. |
| `.local/python/bin/python -m scripts.volume feeds` on a prepared fixture | The benchmark calls the same `measure(feeds_only=True)` entry point, using a separate disposable database receipt. Confirmed 20,000 organizations, 120,000 filings and one million reviewed transfers before measuring. All four first requests met the two-second budget: organization 19 ms, contest 2 ms, full-year filter 29 ms and single-day filter 17 ms. Each matched ETag returned 304. |

The production browser projects exercise 390 px and 1440 px widths in light and dark mode. The paired reader adds direct production HTTP checks to the existing browser matrix. With an ordinary volume fixture, feed compilation took 252.807 seconds. The highest five-second sample of PostgreSQL temporary files was 1,974,377,096 bytes. This benchmark covers the four feed routes. It does not measure a million-transfer corpus with concentrated vendors or committees. Earlier failed attempts, their cause, and the independent route budgets are recorded in the [implementation plan](implementation-plan.md#watch-feed-verification) and [volume report](operations/volume-test.md#explorer-subscription-routes).

At `3add1be`, GitHub passed all 184 browser cases after seven explorer interactions had timed out across all four configurations at 4.8. The remaining HTTP 500 came from the paired committee search. The follow-up bounds relationship evidence lookups to relationship hits and disables JIT on interactive connections. The exact-name query estimate fell from 154,011.74 to 14,292.23. All ordered fields matched on ten searches and two cursor pages across the fictional and official readers. The initial hosted failure did not report JIT duration. The complete native and hosted suites passed at `d874d25`, including the paired filtered searches. [Passing hosted verification](https://github.com/endsandmeans/platform/actions/runs/47562314798) · [Checkpoint diagnostics](implementation-plan.md#paired-disclosure-acceptance)

The [private acceptance procedure](operations/private-disclosure-acceptance.md) was applied to the available official sample. It had 108 organizations and 29 admitted transfers. No exact publisher filing clocks, election attributes, released participant details or objective facts were available for the paired checks. These observations remain unassessable on that sample. The fictional replica verifies the application behavior. Real-record expansion and export, public deployment and adoption of the optional F2 reader retain their existing gates.

## Founder actions in force

The following is the complete [founder actions record](founder-actions.md) at this checkpoint.

# Nothing needed yet

The active work uses reversible defaults. No founder decision is needed now. The actions below remain open. A trigger is the last point at which the project can proceed without a decision. The current work uses bounded local government records and generated fixtures.

| Decide or act before | Action and reason | Default until then |
| --- | --- | --- |
| Expanding an official sample, importing a non-government source, public deployment or exporting its real records | Before sample expansion, review the [cost estimate](operations/cost-estimate.md) and the [indexed reader prototype](decisions/2026-12-04-published-record-access.md), its route budgets, disk use and behavior during withdrawals. Read the saved terms and record the applicable source review. Review the license, commercial-use limits and downstream rights. The command and source-specific scope are in the [terms packet](data-sources.md). Obtain qualified legal review at the separate legal gates. | Prepared government records are available only as bounded local samples. Real exports stay closed. |
| Choosing a third source | Confirm or change the [provisional selection criteria](source-selection.md) against the two existing assessments before naming a candidate publisher. | Use the two existing government publishers. |
| Ingesting a source with ambiguous terms or restrictions on redistribution or commercial use | Take qualified legal advice on the proposed use and record the scope privately before proceeding. The two prepared government samples use the bounded local exception described in Addendum 2. | No new restricted use. |
| First source of objective text or codes | Confirm how exact quotations and publisher codes may represent an objective. | Permit only those two sourced forms. |
| First source of outcome events | Confirm which official events may appear and how to present them near financing. | Record dated official events. Proximity shows timing alone. |
| Needing a method beyond the deterministic list, including scanned-document text recognition | Decide the computation boundary and any OCR review policy. | Rule-based parsing, exact and normalized matching, SQL, graph algorithms and classical statistics. |
| Publishing a real person or importing records principally about individuals | Approve a sourced public-capacity and correction policy, obtain required legal advice and decide export eligibility separately. | Strict capacity requirement, no private contact details or personal identifiers, and no people in bulk exports. |
| Collecting a non-US source or publishing a person resident outside the US | Obtain qualified advice on the source, jurisdiction, permitted fields, corrections and rights before adding the record type. | Organization-only US samples. |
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
| Before any public deployment | Review the pattern definitions and thresholds, focus crosswalk and wording list. Obtain legal review of the explainers, summary templates, label names and focus wording. | Use the provisional rules in Addendum 3 on synthetic fixtures. |
| Before attributing downstream spending to an origin through pooled funds | Decide whether to enable proportional attribution and approve a registered allocation method. | Show receipts and spending separately. |
| Before deploying the explorer publicly | Confirm per-currency thickness boundaries, the small-transfer share, distribution minimum population and mechanism thresholds. Review the terms for each daily filing feed before publishing disclosure timing. | Synthetic thresholds and edition-specific currency terciles. |
| After watch feed uptake is reviewed | Decide whether to add email and its retention model. | Reader-chosen Atom feeds only. |
| Before importing real individual contributions | Review eligible sources, key custody, rotation and rebuilding eligible records before approving keyed-code intake. | Synthetic counts. Private individuals remain unnamed. |

## Account continuity procedure

**Trigger** — Before granting another person access, creating a domain or hosting account, or deploying publicly, whichever comes first. These steps require an organization or account owner. Record completion and recovery locations privately.

1. In GitHub personal **Settings → Password and authentication**, enable 2FA and a second independent method. Open the recovery-codes control and download or print the current codes. Store the copy in a secure location accessible without the primary device and verify that it can be retrieved. Generating a replacement set invalidates the old set. [Account recovery](https://docs.github.com/en/authentication/securing-your-account-with-two-factor-authentication-2fa/configuring-two-factor-authentication-recovery-methods).
2. In the organization’s **Settings → Authentication security**, review the member and outside-collaborator impact, select the requirement for organization-wide 2FA, save and confirm. Reopen the setting and verify enforcement. [Organization 2FA](https://docs.github.com/en/organizations/keeping-your-organization-secure/managing-two-factor-authentication-for-your-organization/requiring-two-factor-authentication-in-your-organization).
3. Choose the continuity route. For an authorized second owner, first verify their own 2FA. In organization **People**, select the member, use **Change role**, choose **Owner** and confirm. Verify their independent access. With a single owner, instead document the recovery sequence, off-device backup factor and how the owner can regain private inventory access. Test that route and record the remaining risk if the owner becomes permanently unavailable. [Organization ownership](https://docs.github.com/en/organizations/managing-peoples-access-to-your-organization-with-roles/maintaining-ownership-continuity-for-your-organization).
4. In repository **Settings → Rulesets**, select **New ruleset → New branch ruleset**. Target the default branch `main`, select **Active**, require a pull request before merging and require status checks. Add the GitHub Actions job `verify` from **Research atlas checks** after an eligible run has posted it. Save and inspect the effective rules on `main` and the next PR. A sole maintainer cannot approve their own PR. Requiring a second approval needs another eligible reviewer. [Branch rulesets](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/creating-rulesets-for-a-repository).
5. In a private secure store, inventory existing accounts, owner roles, backup factors, recovery paths, secret-store references, rotation dates and dependencies. Verify the recovery copy is reachable without the primary machine. Update the inventory when ownership changes or a domain, DNS, hosting or billing account is added. Follow the [recovery procedure](operations/continuity.md).
