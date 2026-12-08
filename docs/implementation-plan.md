# Working application plan

## Performance and integrity checkpoints

1. Audit the merged production reader and synthetic ingestion paths. Record query counts, PostgreSQL plans, reviewed exceptions, natural keys and amendment behavior in the [audit](operations/perf-integrity-audit.md).
2. Enforce the measured route statement budgets, ingestion replay invariants, loop checks and route timing on a smaller profile of the existing volume fixture. Keep the million-transfer invocation and the governed ESLint boundaries.
3. Apply schema changes only for confirmed gaps. Report existing duplicates before adding any uniqueness constraint. Verify the source-first plan on synthetic data and run the full suite and staged artifact check before pushing.
4. Reconcile the merged checks with hosted CI. Share publication version validation within a reader snapshot and verify the fallback count, withdrawn evidence and unchanged reader boundaries.

**Raised in advance.** The migration runner applies its batch in one transaction. Keep index creation under the existing runner and avoid rewrites. Measure the added CI time before choosing its gate. Existing serial reads that depend on prior rows or on a shared snapshot keep documented exceptions.

The audit, replay, route timing and index checkpoints passed the complete native suite. The default test target now includes the smaller volume profile, production statement budgets and loop checks. [Verification results](operations/perf-integrity-audit.md#verified-changes).

The calibrated CI profile passed both the pull-request run and the combined main run. The latter passed 102 data tests, 236 browser cases, five query-count budgets and seven route timings. [Hosted timing baselines](operations/perf-integrity-audit.md#verified-changes).

The merged [selected-evidence repair](operations/volume-test.md#live-evidence-from-a-selected-claim) verified two cold million-transfer readers, exact citations, withdrawal and release. The larger uncompiled register, search, network and filing reads remain separate follow-ups. Start with the register's candidate selection and verify the exact ordered results through withdrawal and release before reusing it in other routes.

The [publication version race](operations/perf-integrity-audit.md#publication-version-race) has a regression check for a single edition-stamp read in the current snapshot and a fresh lookup in the next snapshot. Keep separate historical filing deadlines under the live filings checkpoint.

## Repository disclosure guards

1. Verify effective branch rules and hosted push protection. Record the verified controls in the continuity procedure.
2. Publish disclosure rules and add the offline guards to the public checkout and private companion.
3. Verify the guards on disposable commits and run the full public suite before opening a draft through the Agent PR workflow.

**Raised in advance.** Before changing the guard configuration, use a disposable Git repository to prove that private paths remain allowed in historical trees and that marker and link detection cover entire blobs. Consult the private inventory before publishing a security-control status.

GitHub reported secret scanning and push protection enabled. Disposable commits verified rejection of the private marker, private paths, and private deep links. The native full suite passed 95 data tests, 236 browser cases, and the production HTTP flows. The focused guard suite also passed after extending the direct-link variants. [Mechanical guards](operations/repository-split.md#mechanical-guards)

## Public and private repositories

1. Initialize the private companion from the seven selected records on public main. Verify private visibility and the source SHA before removing the public copies.
2. Remove the public copies and their links. Record the contribution policy and the rules for future repository changes.
3. Verify the public checkout independently with the staged artifact check and full suite. Open the draft through the Agent PR workflow.

**Raised in advance.** Removing a public copy leaves its earlier versions in public history. Confirm the new location before deleting a current public file. Before merging any outside contribution, obtain the legally reviewed contributor agreement and verify the contributor's signature.

The private companion holds the seven records from public commit `0cd1bbd850813104a6665a4535d8f42d85d63a2f`. The contribution policy and repository runbook set the rules for subsequent work. [Decision](decisions/2026-12-07-public-private-split.md)

The isolated public checkout passed the staged artifact check and `make DB=native test` on a disposable database with Node 24.23.0. The suite passed 91 data tests, 236 browser cases, and the production HTTP flows. The public link audit found no links to the seven removed paths.

## Descriptive names in the demonstration dataset

1. Label authored synthetic entities, candidates, parties and filings by type and a stable identifier. Keep record IDs, relationships, citations and disclosure history intact.
2. Exercise search, profiles, charts, contest records and source links through the production reader. Retain the historical-name, similar-name and cross-contest identity controls.

**Raised in advance.** Existing demo records are immutable. Use a fresh demo database to load revised fixture names. Do not reset databases that contain retained official records.

The built synthetic reader showed the new homepage chain and contest names and opened Expenditure Filing 1 at line EX-01. Historical Organization 11 still resolves to Organization 1, and the two ledger versions share their filing label. The contest test uses an amended roster to verify that two candidates with the same name in different contests still have distinct identities. The public reader passed its dataset separation check.

## Explorer and disclosure

[Addendum 4](addenda/004-explorer-and-disclosure.md) governs this sequence. The starting branch was `design/civic-ledger-redesign` at `3611832`. The supplied JSON, renderer, Make target and amended standing instructions were present in the working tree. The initial spec and private companion check passed. Use the existing synthetic reader and validate each checkpoint before committing it.

| Checkpoint | State | Acceptance |
| --- | --- | --- |
| 4.1 Explorer layout | Verified on the synthetic reader | URL selection, two entry questions, responsive panel, no-script and print parity |
| 4.2 Focus and trail | Verified on the synthetic reader | Shareable breadcrumbs, two-step limit, keyboard isolation and name jump |
| 4.3 Diagram content | Verified on the synthetic reader | Currency-specific steps, objectives, expandable small transfers and edge-local purposes |
| 4.4 Comparable attributes | Verified on the synthetic reader | Same-scope distributions, aligned rows, cited timelines and receipts-only trace |
| 4.5 Disclosure timing | Verified on the synthetic reader | Chosen-day replay, filing and publication timestamps, corrections and coverage |
| 4.6 Infrastructure and contributor counts | Verified on the synthetic reader | Keyed ingestion, exact grouping, no private plaintext and reconciled filing locators |
| 4.7 Mechanism labels | Verified on the synthetic reader | Registered thresholds, boundary cases, equivalent treatment and explainers |
| 4.8 Watch feeds | Verified on the synthetic reader and exact million-transfer fixture | Edition caching, canonical filters, conditional requests, rate limits and route budgets |
| 4.9 Acceptance fixtures | Verified through the production HTTP reader | Paired synthetic structures and documented private acceptance procedure |

The specification foundation passed `make test-spec` and `make DB=native test`, including 57 Python checks and all 152 production browser cases. The new isolated Git fixture exercises malformed notes, stale rendering, documentation-only changes and a site commit following an earlier specification edit.

### Explorer layout verification

The before-and-after changes to the explorer are recorded against spec node `s13`. Choose a direction, open an organization, reload its selection and follow its source or profile. On the synthetic reader, Organization 1 received USD 105.25 and sent USD 100.00 among the displayed records. An organization with one undisclosed receipt and no outgoing record showed “No known amount USD” received and “0 USD” sent. The inspector distinguishes these two cases with a separate undisclosed count.

`make DB=native test` passed with 36 official, 116 synthetic and four unavailable-reader production browser cases. After the final totals and layout adjustments, `npm run check:ui`, `make test-spec`, `npm run build` and 20 focused production browser checks passed. A separate axe and layout check at 390 and 1440 pixels in light and dark modes found zero violations and no page overflow. The no-JavaScript case also checked the print caption. The cross-type attribute strip and payer comparison are scheduled for 4.4.

### Focus and trail verification

The explorer reconstructs the breadcrumb from visible relationships and preserves its records in the bounded drawing alongside any separate directed transfer trace. Opening a breadcrumb restores that organization. Keyboard and pointer focus dim other links without changing the URL or removing table records. Additional branches stop two steps from the original anchor. Readers may still request the existing three-step initial view and directed trace.

For spec node `s13`, the new tests cover a valid alternate path, disconnected or missing steps, limited drawing capacity, keyboard isolation, reopening a saved path and jumping to a drawn name. The 20 focused production-browser cases passed in four configurations. The full suite ran 25 UI tests, 57 Python tests and 160 production browser cases across the official, synthetic and unavailable readers.

### Diagram verification

The [post-merge check](https://github.com/endsandmeans/platform/actions/runs/47664051149) saw an empty inspector five seconds after clicking the USD 1 transfer in mobile dark mode. The log did not record whether its navigation request started or completed. The original case passed 16 local mobile repetitions. With fourfold browser CPU throttling, five mouse clicks and five touch taps opened the intended claim in 1.87–2.55 seconds on the local synthetic fixture.

The browser check now waits for the expanded diagram URL, uses touch on mobile and follows the inspector citation to the locator field for `transfer_lines.18102`. The five-second inspector assertion and the adjacent-line exclusion still apply. A failure reports whether the link received the click when its document is still available, which requests matched the destination, their response timings and whether the browser reached it. Holding the selected claim response in a disposable test produced the empty inspector and recorded a touch activation and an outstanding request. The original hosted log cannot establish whether that request was outstanding. All 12 affected local production-browser cases passed at 390 and 1440 pixels in both themes.

The synthetic diagram filing contains two USD items from the same payer (999 and 1), a separate EUR payment and a receipt whose payer and EUR amount are explicitly undisclosed. The smaller-transfers row opens the 1 USD filing line. Its reported purpose and support indicator stay with that line. Home, profiles and the network use the same transfer marks. Network share links and exports carry the edition, comparison day, distribution scope and method version.

The first withdrawal test assumed the old ledger supplied all transfers. With the independent filing present, the test now checks the exact surviving four assertion IDs and that withdrawing the independent filing also removes its quoted fields. Keyboard-accessible node names and descriptions are separate, and the visible amount label has a registered pointer target. On the bounded official sample, direct query measurement for 12 record IDs with `EXPLAIN (ANALYZE, FORMAT JSON)` took 13.01 seconds before and 1.02 seconds after using the admitted transfer set once and looking up the original filing by its primary key. This measurement does not establish million-transfer performance.

The full `make DB=native test` passed 58 Python tests, 25 UI tests and 164 production browser cases (36 official, 124 synthetic and four unavailable). The browser test measured the three actual SVG stroke widths, checked the separate hollow dashed line, and opened the source-specific purpose from the small transfer on both viewport sizes and themes. The final build also passed the four focused cases with the explicitly undisclosed payer label.

### Organization comparison verification

At spec nodes `s13` and `s14`, the organization strip reuses source citations and original-currency transfer evidence across profile, search and both sides of a selected relationship. A reader can sort one filed attribute across the recorded type and jurisdiction. The trace follows receipts only. Unknown and inapplicable values are separate. Disclosure replay, infrastructure counts and feed rendering use this strip at their respective later checkpoints.

In a five-member USD population the third value placed at 60%, with discrete distribution points of 1, 2, 3, 4 and 5. Filtering the period removed ineligible transactions. In a nine-payer test, eight displayed payers each retained their 11.1111% share of all nine receipts. Three PostgreSQL regression tests passed. The immutable v1 attribute definition remains available. Version 2 adds the ordered search query as a method owner. For the three first eligible IDs of the bounded official sample, the comparison read returned five rows in 2.52 s, with 29 transfers and 108 organizations visible.

The complete `make DB=native test` passed 25 UI tests, 61 Python tests, both HTTP reader flows and 168 production browser cases (36 official, 128 synthetic and four unavailable). Four additional production cases followed the formation-date sort and source links.

### Disclosure timing verification

Open Committee A, choose May 6, 2025 and compare the two columns. The chosen-day record has USD 1,000 of spending, the May 12 reporting deadline and no eligible funding receipt. The current record includes the receipt filed May 13 and first released May 15. May 14 still excludes it. The explicit filing reference links to the earlier spending line. The UTC cutoff, original filing locator and two clocks are shown with the facts.

The PostgreSQL tests exercise separate filing and release days, month precision, absent release history, current withdrawal and an amendment that changes a 15 GBP historical item to 18 GBP on its release day. An initial official-sample query exceeded 10 seconds because the planner revisited the typed filing views within the clock join. Materializing the eligible records once reduced the measured read to 2.67 seconds for the sampled profile. The citation clock read took 0.91 seconds. This measurement covers the bounded sample. The first full run detected migration 066 changing while its disposable test database was active. On the final migration, a new isolated PostgreSQL cluster passed all five focused checks, including deliberate checksum drift, import rollback, immutable clocks on replay, amendment history and current withdrawal.

The hosted 4.4 run was cancelled 15m16s into a job with a 15-minute ceiling. Its 128 synthetic browser cases had passed. The verification job now allows 25 minutes with the same assertions, database statement limits and route budgets. The [hosted 4.5 job](https://github.com/endsandmeans/platform/actions/runs/47548816755) passed in 16m17s. At 4.5 the filing locator also appears in the optional clock table. The ledger regression now checks the visible citation definition.

The final `make DB=native test` passed 64 Python tests, 25 UI tests, both HTTP reader flows, withdrawal and reconciliation flows, and 172 production browser cases (36 official, 132 synthetic, four unavailable). The chosen-day and source-locator paths also passed four focused cases each.

### Filing participant verification

At spec nodes `s13`, `s14` and `s20`, the synthetic intake groups exact normalized contributor name, ZIP and employer inside one key version. The private key and original matching fields stay outside SQL. The CLI checks each line against its immutable minimized source and rejects a changed replay. Namespace-qualified organization matching requires the publisher's organization type. The existing official connectors keep their source-specific allowlists.

Open the comparison between Committee A and Committee B. Both report the same treasurer, address, bank and two payee roles. The custodian serves one committee. Both report two common contributor groups. Their amounts are 50 and 15 USD at the first committee, and 75 and 25 USD at the second. Each committee has 100 USD in total itemized contributions. Select the first 50 USD total to inspect both its 30 and 20 USD filing lines. The source also shows the four organization identifiers with their own numbered locators.

Four database and CLI tests passed on a disposable database. A newer withheld filing also removed both kinds of earlier locator. A generated private name, employer, address and secret were absent from its data-only dump and from successful and rejected CLI output. Tests cover normalization, key separation, exact replay, withdrawal, an out-of-period query and active-reader isolation. Eight focused production browser cases passed across both widths and themes. The full suite initially caught an older isolation assertion that assumed no synthetic identifiers existed. Its replacement checks the active dataset and excludes both imported official identifiers explicitly. A separate production HTTP test inserted fresh private canaries, opened the profile, followed its filing locator and downloaded the synthetic network. The HTTP responses, export and running server log contained none of the private fields, code digests or test key. For three organizations on the bounded official reader, the identifier lookup took 0.176 s. The infrastructure query returned no rows in 0.229 s, and the comparison returned five rows in 2.122 s.

The full `make DB=native test` passed 67 Python tests, 25 UI tests and 176 production browser cases (36 official, 136 synthetic and four unavailable), including the new privacy HTTP flow. The additional superseding-filing test passed in the separate four-test participant run. Official imports stayed within their existing sample.

### Mechanism label verification

At spec nodes `s13`, `s14` and `s32`, the diagram and comparison strip read the same four registered methods. Select a badge on the graph or open it from the organization profile. Its explainer gives the threshold. The strip provides the observed value, qualifying organization count and filing links. Shared views and the synthetic download record the label versions. The [threshold decision](decisions/2026-12-05-mechanism-thresholds.md) is due for review before public deployment.

The PostgreSQL boundary cases cover formation before, on and after the 30-day boundary, donor disclosure before, on and after election day, exactly 80% and 79.99% funding in separate currencies, and incomplete receipts. Removing a cited filing changes the measured shares and can remove a chain label. Four focused production browser cases followed the badges to the registered explainers at 390 and 1440 pixels in both themes.

The full `make DB=native test` passed 71 Python tests, 25 UI tests and 180 production browser cases (36 official, 140 synthetic and four unavailable). The independent three-test PostgreSQL run also verified that a cycle through the spender cannot supply a qualifying chain. The specification and private companion link the mechanism rule to note §16.

Hosted checks at 4.6 and 4.7 timed out at the four-second server-start probe. Both jobs completed their Python suite and official-reader browser cases. The probe followed a redirect and attempted a cold homepage render before the synthetic research flow started. The startup check now probes the HTTP listener through a missing route. The research flow still opens the complete homepage with its normal HTTP checks. The separate three-second volume budget remains in force.

### Explorer interaction timing

The hosted readiness fix passed the official reader and reached the synthetic browser suite. Thirty-two interaction checks failed on the [hosted job](https://github.com/endsandmeans/platform/actions/runs/47552922190). Eleven failed in a concurrent local volume run. A selected transfer took 3.273 seconds on a single local HTTP request. The mechanism read spent 894 ms planning and the comparison read spent 440 ms planning. Reusing the two parameterized plans reduced subsequent planning to below 1 ms in the same database session. Independent executions still use the current reader and a fresh transaction snapshot. An empty participant lookup now ends before the two participant calculations. All 12 focused graph keyboard, branch and trace cases passed on the production build with the original assertion timeouts at both widths and themes. The [hosted run at `bef4cd4`](https://github.com/endsandmeans/platform/actions/runs/47555465382) passed the official cases and 116 of 140 synthetic cases. Twenty-four synthetic interaction checks exceeded their existing assertions across keyboard navigation, graph selections, branches, trace, filters, saved trails and diagram citations. Plan reuse alone did not resolve hosted timing. The local production measurements below include the subsequent join and filing-reader changes.

### Watch feed verification

The synthetic HTTP reader has organization and contest subscriptions and accepts the registered category, date and geographic filters. On the small fixture, two successive compiles produced the same edition and kept the static file timestamp. A matching ETag in weak form returned 304. Withdrawing a filing caused both the contest feed and organization feed to return 503 for their old ETags. Rebuilding removed the withdrawn filing. A separate transaction that acquired its ID before the build and committed afterward also invalidated the feed. An association with an export-restricted filing disabled an existing organization subscription. A separate digest of eligible content prevents reuse when filing bytes stay the same. Invalid and duplicate filters were rejected, the peer limit returned 429, and the private scope probe was absent from the server log.

The million-transfer fixture contains 20,000 organizations, 120,000 filings and 1,000,000 accepted transfers. The canonical edition lookup took 0.956 s and the export-eligible organization count took 62.353 s. The first all-record compile was cancelled after PostgreSQL temporary files reached 46 GiB. The SQLite index was 14 MiB at that point. The temporary files returned to zero after cancellation. A serial bulk plan exceeded a 2 GiB per-backend temporary-file limit before emitting the full feed catalog. These are compiler measurements. Those attempts could not verify the feed routes. The final measurements below use a complete edition.

On the disposable indexed reader, splitting the export into separate record families let the compiler finish in 379.013 seconds under a 6 GiB single-worker temporary-file ceiling. It produced 20,000 static organization feeds. The earlier 2 GiB run stopped in the organization comparison, after extracting the records. In the first production HTTP trial the static organization and contest responses met the two-second budget and honored their ETags. Both the full-year filter and an independent single-day filter returned HTTP 503 after about five seconds on all four attempts. The filter path recomputed every organization’s comparison to display one page. These figures describe the disposable indexed reader. The fresh canonical fixture independently reconciled to 20,000 organizations, 120,000 sources and one million accepted transfers.

The canonical compiler exceeded 6 GiB of temporary space after 259.776 seconds on its first split build. The attribute plan joined eligible entities and documents before matching their filing attributes. Preserving the declared join order returned all 40,000 attributes in 2.323 seconds under a 1 GiB cap. The next bottleneck was an empty geographic-association query. Starting from the cited geographic assignments returned zero rows in 0.025 seconds on the canonical fixture. The current feed method preserves its first registry version. Its second version calculates scoped cash rows from the admitted original-currency ledger when the organization has no peer jurisdiction, committee calculation, shared item or qualifying chain. The PostgreSQL profile method and feed ledger agreed on all amounts and filing citations in four small-fixture scopes, including signed amounts, unknowns and a self-transfer.

Materializing geographic assignments helped the empty million-transfer fixture but slowed the populated official sample. Six official browser cases failed. The geographic reader now checks for assignments once and preserves the original join when records exist. The cash reader also looks up each admitted transfer's immutable filing by its primary key. Its first 64 rows arrived in 12.049 seconds on the canonical fixture. The previous query had produced none after 195.432 seconds. Seven comparison and API contract checks passed, including comparison against the original reviewed relationship before and after withdrawal.

On the bounded official sample, keeping the declared join order for the prepared comparison, disclosure, participant, trace and label reads preserved all five result digests. The production explorer took 1.114–1.128 seconds, the organization profile 2.601–3.345 seconds and the evidence page 0.390–0.399 seconds over two requests each. These timings cover the sampled pages only.

The original volume load reconciled exactly. Reapplying the migrations subsequently recognized any synthetic entity as the demonstration dataset and inserted an additional 13 entities, 12 sources and five transfers. The 1,000,005-transfer compile ran for 1,048.853 seconds before cancellation during label calculation. Intermediate query timings on this database describe a mixed corpus and cannot establish the feed budgets. Migration replay now recognizes the original demonstration ledger explicitly. The isolated database regression preserved one independent synthetic entity and zero filings or assertions. Feed measurement also repeats all five count checks before building its edition.

The final canonical build used the ordinary reader without the optional F2 projection. Checking eligible filings directly for a mapped expenditure indicator returned zero in 0.122 seconds. Expanding every transfer to prove the same absence was cancelled after 168.159 seconds. The method still runs in full whenever a committee or a possible qualifying expenditure exists. The final build and all four HTTP cases passed. Exact times and storage are in the [volume report](operations/volume-test.md#explorer-subscription-routes).

The production suite passed all 25 UI checks, 36 official, 144 synthetic and four unavailable-reader browser cases, and the suppression, rights, citation and withdrawal HTTP flows. The final database suite passed 74 tests. A separate final production feed run verified the catalog against the database before and after an export restriction, returned 304 for matching ETags and reconciled filing citations and decimal amounts to the profile method in four scopes.

**Raised in advance.** Before exposing a feed cache to another reader, verify the receipt against the database instance, including older transactions that commit after compilation. Before a larger local build, cap PostgreSQL temporary files and measure the compiled index and static files separately. The data-format review is recorded in the [Atom decision](decisions/2026-12-05-watch-format.md).

### Paired disclosure acceptance

The Addendum 4 verification report is kept privately.

The isolated corpus uses two different quoted objectives with matching organizational roles and filing histories. Each case includes a recently formed committee, a nested sole-funded committee and a diversified long-standing comparison. Two vendors also serve 200 committees without financial connections to the paired cases. [Private acceptance procedure](operations/private-disclosure-acceptance.md)

The paired database contains 214 organizations and 18 transfers. Across both quoted causes the subjects had the same four labels, a 90% source share and a donor disclosure three days after the election. The nested committees had a 100% source share and a four-day delay. Neither long-standing control qualified. Each treasurer served two committees and each vendor served 204. Six dated profiles and six conditional feeds reconciled to filing evidence. The graph and search results used the same badge order. The official reader returned zero synthetic organizations.

On this fixture the comparison query took 9.430 seconds with its default plan. Preserving the declared join order and preferring set joins took 0.876 seconds with the same results. Repeated relationship scans also exceeded the production five-second SQL limit. The revised reads returned the same four cited relationships in 46 milliseconds. The two bounded readers retained their comparison result digests.

The final native suite passed 25 UI tests, 74 Python and database tests, 36 official, 144 synthetic and four unavailable-reader browser cases, and the paired HTTP workflow. The latter checks the ordered component and control presentation on both paired profiles and resolves a filing citation from every subject, child and control feed.

The hosted 4.8 run passed 116 of 144 synthetic browser cases. Seven explorer interactions exceeded their five-second assertions in all four configurations. At `3add1be`, the hosted reader passed all 184 browser cases, the withdrawal checks and the conditional feeds. The paired committee search then returned HTTP 500. Its search plan budgeted three relationship lookups for each of 31 projected hits, including names and source records. PostgreSQL estimated 154,011.74 cost units for the search, above its 100,000 default JIT threshold. Native PostgreSQL lacked LLVM, and the hosted error did not include a compilation duration. [Hosted 4.8 result](https://github.com/endsandmeans/platform/actions/runs/47558900658) · [Hosted 4.9 result](https://github.com/endsandmeans/platform/actions/runs/47560681755)

The search now resolves relationship evidence only for hits that open an evidence page. Its estimated cost for each exact committee name fell to 14,292.23. Category-filtered search still had an estimate above the JIT threshold. The interactive reader disables JIT for its five-second queries. Ten before-and-after searches and two additional cursor pages returned identical ordered fields, citations, documentation and amounts on the paired and official readers. The production acceptance flow passed both committee searches with and without the funding filter. Both reader logins reported JIT off and a five-second statement limit. At `d874d25`, the complete native and hosted suites passed, including all 184 browser cases, the paired filtered searches, and the earlier withdrawal and citation checks. The hosted artifact scan passed for 401 staged blobs and 1,652 blobs in repository history. [Passing hosted verification](https://github.com/endsandmeans/platform/actions/runs/47562314798)

**Raised in advance.** When hundreds of committees share a filing participant, exercise the actual profile and evidence pages with the reader's five-second SQL limit. Check identical badge order, amounts, timing and source links on both sides. Before applying the procedure to an official sample, record which necessary inputs are present. Carry missing history through as unknown.

### Mobile trace and zoom verification

The [replacement PR run](https://github.com/endsandmeans/platform/actions/runs/47566653541) passed 143 of 144 synthetic browser cases. Its mobile trace inspection did not display the first transfer's evidence link within five seconds. The log lacked the request status and duration, so it could not distinguish a navigation failure from a slow render. The [preceding run](https://github.com/endsandmeans/platform/actions/runs/47566609289) failed the mobile keyboard zoom after applying filters. The zoom-in button was enabled in the server HTML before the viewport could process input.

Both zoom controls now start disabled and become available according to the initialized viewport scale. The server-render test checks the initial state and the keyboard test exercises the first available zoom. The trace test records the selected URL state, response status and request timing on failure. Its evidence target and five-second assertion are unchanged.

Opening the trace inspector also replanned financial totals, transfer marks and cited evidence. Those fixed statements, edition lookup and filter options now reuse PostgreSQL plans on each connection. Every selection executes the queries in the active reader snapshot. Two simultaneous mobile readers opened the expected citation on all six local selections before and after the change. The streamed responses took 0.73–1.11 seconds before and 0.52–1.07 seconds afterward. The local sample did not reproduce the hosted five-second failure.

All 12 focused browser cases passed in the production build across mobile, desktop and both themes. They cover keyboard zoom, the cited two-transfer trace and the explorer without JavaScript.

The full native run also exposed a slow official source page in both desktop themes. On that filing, the fact-clock and participant-locator queries took 1.44 and 0.92 seconds to execute even after a previous read, in addition to planning. The existing reader strategy for population queries reduced those execution times to 129 and 53 milliseconds. The same filing still returned the same two fact clocks and no participant locators. With two desktop readers following the actual citation, six source links became visible in 2.32–3.84 seconds after the change, within the existing five-second browser assertion.

### Filtered branch verification

The [checkout update run](https://github.com/endsandmeans/platform/actions/runs/47579070457) passed 143 of 144 synthetic browser cases. The mobile dark branch test clicked Expand but did not find the added evidence row within five seconds. The run did not capture the destination request. The HTTP test harness now collects PostgreSQL planner statistics after loading its disposable fixture. The branch and trace assertions report whether the intended URL committed and whether its response finished if the expected evidence is missing.

Two concurrent local mobile readers expanded the same branch four times each. The evidence row appeared in 819–1347 ms before collecting statistics and 824–845 ms after. Both runs returned the expected citation on all eight clicks. These measurements did not reproduce the hosted timeout.

### Audit of completed work

| Component | Conflict or missing evidence | Revision |
| --- | --- | --- |
| Network page and inspector | Traced chain precedes graph; controls live in separate cards | 4.1 consolidated the controls beside the diagram and retained inspection URLs and the accessible table. |
| Graph drawing | Amount labels exist; a funding category uses one stroke width | 4.3 retains the printed amount, uses per-currency width steps and distinguishes an undisclosed amount with a hollow dashed line. |
| Privacy policy and intake allowlists | Existing transfer imports discard private fields | 4.6 added a separate minimized synthetic intake, checked the database, exports and logs, and retained the official connector allowlists. |
| Synthetic reader | Existing transfer chains lack deadlines, registration infrastructure and late disclosure pairs | 4.5–4.9 added dated disclosures, participant roles, two replicated structures and long-standing controls. |
| Mechanism labels | The diagram and comparison strip lacked threshold methods and filing links | 4.7 uses one reader query for all subjects. The four neutral badges open versioned definitions. Figure and table use the same results. |
| Election rule | An unconditional alert ban conflicts with reader subscriptions | 4.8 limits subscriptions to reader-chosen scopes and preserves the restriction on site-chosen emphasis. The Addendum 3 reference and roadmap record that boundary. |
| Volume fixture | Existing budgets cover four research routes | 4.8 verified separate organization, contest, full-year and single-day feed budgets on the canonical fixture. |

**Raised in advance.** At 4.5, existing source retrieval and claim-review timestamps establish those events only. Before presenting historical comparisons, establish first site publication from a publication event, preserve the original filing precision and report unknown history explicitly. Exercise a late filing, amendment, delayed site publication and current withdrawal on separate dates. Before publishing an edition cache, exercise withdrawal and suppression against cached content. Before enabling keyed ingestion, define how a changed key affects comparability across editions.

## Addendum 3 public layer

Addenda 1 and 2 were present. The working tree was clean and incremental F2 was paused at checkpoint 1. The four publication decisions are recorded in [first user](decisions/first-user.md), [motive and cause](decisions/entity-motive-and-cause.md), [focus comparison](decisions/published-focus-comparison.md) and [race scope](decisions/race-as-scope.md). Work on the public layer uses synthetic records. Incremental F2 remains required before larger real imports.

| Checkpoint | State | Acceptance |
| --- | --- | --- |
| 4.1 Plain-language summaries | Verified on the synthetic reader | Two connected transfers render in payment order with cited names, periods, exact amounts and a method per sentence. |
| 4.2 Focus comparison | Verified on the synthetic reader | NTEE crosswalk v1, cited assignments and a dated, edition-wide transfer ledger under the current filters. Five documented transfers are required to show a rate. |
| 4.3 Pattern labels | Verified on the synthetic reader | The two subjects spent 80% and their two nested committees spent 100% in qualifying receipt windows. Both controls received no labels. The public pattern method reported four organizations. |
| 4.4 Funding tree | Verified on synthetic fixtures | Three-step traversal, both original-currency ledgers, focus against the origin, native keyboard navigation, withdrawal and pagination passed. All 101 payments above the 100-line limit remained reachable on six pages. |
| 4.5 Mechanism explainers | Verified locally | Ten versioned entries cover the six initial subjects and five pattern labels. Follow each reference from the methodology catalog. |
| 4.6 Race pages | Verified on the synthetic reader | Synthetic contests, publisher-sourced support or oppose, scoped reconciliation and a route budget. |
| 4.7 Public entry point | Verified on synthetic fixtures | Race selection, cited chains, counts, explainers and direct access to the research view. |

### Checkpoint 4.1 verification

Open the synthetic network, choose a destination and trace outgoing transfers. Each sentence names one payment. A name opens the cited name attribute. A period or amount opens the transfer’s source locator. The method link opens the definition. The existing directed path, ledger and evidence links remain available. [Local demonstration instructions](../README.md).

The template group `public_chain_v1` and migration 062 give chain summaries their own immutable version. Existing claim templates keep version 1. The CI wording register owns the initial banned terms. Missing citations, challenged steps, missing amounts and disconnected steps suppress the summary. Uncited numeric literals fail validation. No elapsed-time claim appears.

The desktop and mobile trace tests opened the two-transfer path and verified eight cited values and both method links. The retained demo was also checked over HTTP by following each link to its source locator, attribute anchor or method definition. The retained official HTTP research path passed. An intermediate check exercised a six-link build against the later eight-link period assertion. Rebuilding from the final source produced eight links on both viewports.

The native gate (`source .local/native-review/environment.sh && make DB=native test`) exited 0 with 22 UI tests, 56 database tests, the production build, 76 headless cases and six HTTP workflows. The additional registry persistence test passed separately with `.local/python/bin/python -m unittest tests.test_data.DataLayer.test_public_chain_registry_preserves_its_own_version`. The first public slice is ready for reader feedback before extending the feature set.

### Checkpoint 4.2 verification

The synthetic reader compares reviewed NTEE assignments in transfer tables, traced steps, evidence and the calculation ledger. In the baseline fixture one of ten documented transfers linked different groups. For April 1, 2025 the rate was one of five (20.0%). Restricting that day to funding left four transfers and displayed the minimum-count notice. The five ledger links resolved to the five expected assertions, including a transfer with an unknown amount. Withdrawing one same-group transfer changed the unfiltered rate to one of nine (11.1%). The old edition link stopped showing the comparison. Withdrawing the code register removed both codes and yielded “no stated focus”.

Across desktop and mobile, in both themes, the focus test opened the payer’s code at its source-field anchor and the five contributing records from the rate. Shared links and synthetic export metadata identify the same crosswalk and population. An unsupported crosswalk version displayed the unavailable-view page. The local checks passed 75 Python tests, 25 UI tests and 188 production browser cases (36 official, 148 synthetic and four unavailable-reader).

The [initial hosted run](https://github.com/endsandmeans/platform/actions/runs/47585953089) passed all four focus cases. One desktop-dark trace selection missed five seconds after the server returned HTTP 200 and before the response finished. Two local readers selecting the same trace six times repeatedly triggered population queries. For calls over 20 ms the probe recorded 12 mechanism reads, six organization comparisons and four focus reads. Reusing the complete built-in funding population for a verified synthetic edition reduced those counts to one each. The six final evidence links appeared in 0.84–1.43 seconds locally. The first two response bodies took 1.30 seconds, versus 0.97–0.98 seconds in the initial local run. These local runs did not reproduce the five-second timeout.

Only the fixed, all-dates funding view with at most 64 published transfers shares these results. Date, place and role filters use their scoped queries. The 65th transfer switches the edition to the full calculation. Every request checks its edition and keeps its own selected identifiers.

The provisional minimum is five transfers. Review it with the crosswalk before public deployment. Pattern-label verification follows below. Incremental F2 is still required before larger real imports.

### 4.3 pattern-label verification

On the paired fixture, open either fictional subject, read its spending percentage and the four-organization scope count, and follow the label to method version 1. The evidence links identify the receipts and expenditure. Both causes have the same results in profiles, graph selections, search and filing feeds. Both controls have zero labels.

The exact 80% receipt and 50% spending boundaries and days 0 and 60 qualified. Spending of 49.99% and day 61 did not. Two receipts covering the same payment produced one spending citation. A support indicator without the expenditure code and spending in a different currency added nothing to the numerator. Unknown eligible spending withheld the label. Withdrawal removed the affected case. In a separate two-currency fixture, a targeted organization saw two qualifying organizations before withdrawal and one afterward in both currency rows. The public reader returned zero synthetic cases.

Local verification covered the production build, all 188 browser cases, the database and UI suites, and the paired HTTP flow. The initial HTTP assertion matched the common label-version metadata on a different method link. Selecting the exact metric parameter exercised the intended explainer and passed. Funding-tree acceptance follows below. The existing review of labels and thresholds remains due before public deployment.

### 4.4 funding-tree verification

Open a synthetic organization profile, choose “Follow outgoing transfers”, expand a small payment, then open the underlying records for either percentage. Focus comparisons use the origin’s code even at later steps. An expenditure’s candidate, direction and purpose come from that filing line.

The fixture reconciled all three levels against independent sums of the transfer and itemized receipt records. A 1.99% payment collapsed and a 2% payment stayed visible. A signed outgoing amount withheld the sender percentage while preserving the recipient percentage. Withdrawal removed the branch and invalidated the old edition URL. All 101 payments above the 100-line limit appeared once across six pages, each with its full-scope 0.9901% share. The outgoing ledger also returned 101 filings.

The first browser check expected a shortened percentage. The reader rendered its registered precision of 0.1000%. The keyboard check then identified a same-page link that scrolled without focusing the repeated node. The shared link now uses a native anchor for fragments. All four browser projects opened the collapsed target and focused it. JavaScript-disabled and enhanced lists returned identical filing IDs and text. The public reader returned HTTP 404. The complete local suite passed 77 Python tests, 25 UI tests, 196 browser cases and both fictional causes through the production reader.

The first hosted run returned HTTP 500 on page one of the 101-payment denominator ledger. The runner did not retain the database error code. On a local fixture with the preceding 65 payments and the 101 test payments, the original plan executed in 3,412 ms. The identical SQL took 193 ms with the population settings already used by the tree. Production HTTP page times for 50, 50 and one record fell from 2.154, 1.437 and 0.545 seconds to 0.645, 0.267 and 0.213 seconds. The five-second database deadline and all 101 links were preserved. A synthetic HTTP failure now reports available PostgreSQL error codes. [Initial hosted run](https://github.com/endsandmeans/platform/actions/runs/47596664625)

#### Funding-tree volume verification

The benchmark now opens the tree for volume organization 42 and verifies the first page against the fixture. The 1,010-transfer control met the three-second budget and followed its filing citation. On the published million-transfer fixture the tree returned HTTP 500 on all four requests. The tree-level query exceeded the five-second database deadline. The independent filing request timed out reading disclosure clocks. Scale acceptance remains open for both paths. [Measurements and bounded-query trials](operations/volume-test.md#synthetic-funding-tree)

The repair checkpoints are to verify the tree and filing-clock rows against the authoritative reader on a small fixture, measure the production tree and its linked filing on the million-transfer edition, then test withdrawal and restricted coverage. Reuse the existing edition validity check and preserve live reads wherever the compiled evidence is incomplete.

The paired synthetic fixture reproduced the same visible transfers, percentages, filing dates and links before and after invalidating an otherwise identical edition. The first million-row compilation exceeded an eight-minute diagnostic deadline. Its plan joined on dataset and applied the assertion ID afterward. Planning that cursor with hash joins returned the first row in 45.747 seconds. The independent filter-options and citation queries also reached their five-second deadlines. The remaining checkpoints exercise those controls through production HTTP and repeat the linked-filing check after a withdrawal and republication.

The source reader also evaluated the same private-document exclusions for each of 120,000 source records. Computing the excluded keys once applied the existing export rule to that population in 0.596 seconds. The regression fixture compares each visible source with the original rule, including an institutional-capacity filing and reviewed shared synthetic documents.

With the tree, clocks, primary locators and filter options indexed, all 20 links matched on the million-transfer fixture and the selected filing opened. The timed pages took 4.072, 3.968 and 3.727 seconds. The page identifier lookup took about 1.5 seconds even when the registry and individual filing lines had no identifiers. Checking both inputs first reduced that lookup to 0.09 seconds. Populated FEC, IRS and synthetic filing identifiers passed their positive, withdrawal and replacement controls.

The first [hosted run](https://github.com/endsandmeans/platform/actions/runs/47685296362) passed 52 public and 180 synthetic browser cases. A later index assertion expected a restricted filing after the privacy flow had withdrawn it. The production reproduction counted one restricted filing before withdrawal and zero afterward. The index assertion now checks the original fixture immediately after publication. The later privacy and watch flows still run their withdrawal and access checks.

The repaired million-transfer edition met the three-second budget on all three timed reads and opened the expected filing locator. After withdrawal, the old shared URL refused the edition. Before republication both live paths returned HTTP 500. See the [measured requests](operations/volume-test.md#synthetic-funding-tree). Republication took 401.186 seconds. The replacement page opened in 2.187 seconds with the expected 20 links and filing locator. All 40 sampled amounts and 80 percentages across both editions reconciled to the original fixture transfers. That run left the interval between withdrawal and republication open. Incremental F2 remains paused at checkpoint 1.

The rebuild repair has three checkpoints. Profile the live requests with the publication invalidated. Bound the live reads and compare their results with the existing reader, including restricted sources, supplemental citations, and complete currency denominators. Then require fresh HTTP requests to return verified totals and filing locators before and during republication on the million-transfer fixture.

The live filter and filing queries now begin with the requested category or source key. The synthetic tree takes candidate assertion IDs from indexed organization memberships and applies review, revision, source and withdrawal checks before selecting each page. It chooses the visible lines first and calculates their shares in bounded batches against complete currency denominators in the same database snapshot. The reader still refuses a superseded shared edition.

An early live calculation exceeded five seconds after withdrawal even though the uncached control passed. That path calculated first-level shares before discovering it would discard most of those lines. The separate selection and calculation steps load shares only for the displayed page. Broader trials also exceeded the statement deadline on the paired research register and on the official category list. Filing lookups now use separate database views and the official register uses its original population query.

The final withdrawal run kept the tree and surviving filing available both before and during republication. Requests during the rebuild took 7.014 and 7.993 seconds. The live tree matched all 20 expected links, 20 amounts and 40 independently calculated shares. The superseded shared edition was refused. The replacement tree opened in 2.106 seconds after a 291.863-second rebuild and opened the correct filing locator. See the [rebuild measurements](operations/volume-test.md#live-reads-during-republication).

**Raised in advance.** A scoped lookup can inadvertently miss amended assertions, merged organizations or other receipts in a currency total. Before adopting the lookup, use the original admission rules and compare the complete ordered result for the same database snapshot. Never serve the previous edition to a request that begins after withdrawal.

### 4.5 Mechanism explainer verification

Open **Methods & coverage → Mechanisms in the filings**, select a subject and follow the reference beside a paragraph. A pattern badge opens its explanation and calculation on the same page. Chain summaries explain earmarking, while focus and spending markers link to the corresponding filing guidance. The publication check compared the article titles and text with 168 distinct official names and aliases in the retained local database.

The native suite passed 77 database tests, 26 UI tests and 204 production browser cases. Both readers opened all ten edition-one articles and exercised the unavailable-edition path. The official reader also verified the precise reference destinations. Negative tests rejected missing and unregistered citations, including an inherited object key. The accessibility checks covered both viewport sizes and both themes. The staged artifact check passed.

### 4.6 Race page verification

The contest register and spending line are distinct records. The existing watch index assigns whole filings to a contest and cannot identify which candidate a payment concerns. The race page requires a unique candidate identifier in that contest and a distinct filed transaction for the spender. Unknown positions remain unreported. Filed results appear with the timing notice. The state and district selector works without an address.

The sample House contest has three USD payments. Its independent publisher control is USD 66.55. The two spenders account for USD 51.35 and USD 15.20. Each line links to its filed candidate identifier and position. Another contest has a roster but no spending filings. The latest exact source day in the demonstration advances to November 18, 2026 with the new fictional filings.

**Raised in advance.** The live edition query, receipt trace and pattern counts can exceed the HTTP budget at one million transfers. The first trial measures the live path. The second verifies a compiled first page against the same reader in the publication transaction. A changed database snapshot must invalidate it before a withdrawal can affect the next response. Before real candidate intake, address the [people-policy gate](founder-actions.md). The [FEC terms record](data-sources.md) describes the prepared fields.

The timed selector requests peaked at 0.953 s and the published contest page peaked at 2.740 s on the million-transfer fixture. A committed invalidation returned the correct USD 21.25 line and citation in 10.489 s with a notice that the optional context was unavailable. On the smaller fixture, withdrawing EX-01 reduced USD 66.55 to USD 25.30 and changed the control status to unreconciled. The indexed and live HTML text and control destinations matched before the withdrawal. [Volume measurements](operations/volume-test.md#synthetic-contest-pages).

#### Race context during republication

The next checks reproduce the missing receipt trace and mechanism labels on the million-transfer fixture, compare a scoped trace with the existing ordered receipts and citations, then verify the production race page after invalidation. Keep the five-second database deadline and the three-second published-page budget.

**Raised in advance.** Receipt concentration can change if a smaller payer or a negative amount is omitted. The trace must use the complete admitted receipts for each currency. A mechanism label's count covers the full eligible population. A fast empty result is valid only when the selected spender cannot meet any registered rule.

Both original queries reached the five-second database deadline on the million-transfer fixture. The scoped reader returned eight receipt steps in 0.840 seconds. The spender was in the ordinary-organization class and had no documented outgoing transfer carrying either of the publisher codes needed for its possible mechanisms. Checking that took 0.816 seconds. If a spender can qualify, the reader still computes the full registered label population before displaying its count.

The published contest passed all three timing checks at 0.961–1.082 seconds. After withdrawing one cited receipt, the live race page opened in 9.191 seconds with its unchanged USD 21.25 spending line, eight corrected receipt shares and the expected replacement filing locator. The first withdrawal trial timed out when opening its replacement filing. The source-keyed clock reader now skips attribute and typed projections when the filing has no corresponding records. The [benchmark](operations/volume-test.md#live-race-context-after-invalidation) records the earlier anomaly, the corrected behavior and the remaining scale coverage.

The native suite passed 77 database tests, 26 UI tests and 220 production browser cases. Both reader roles exercised the selector and the indexed and live paths. The synthetic coverage assertion now accounts separately for the eight contest records, and the coverage footer uses the latest fictional filing date. The publication check rejects a mismatched compiler revision.

The next race scale check adds one authored spending line for a qualifying committee to a separate mixed million-transfer fixture. Verify both filed amounts and the committee's qualifying labels through a transfer-evidence withdrawal and release. A withdrawal from the funding chain can change its labels while the separately filed race spending remains visible. Use cold production HTTP reads and keep the withdrawal fixture separate from the retained published edition.

1. Compare the race receipt trace and label statements with their existing five-second deadlines on the same synthetic snapshot. Keep the publisher lines and race total independent of the optional funding context.
2. Reuse the bounded synthetic receipt traversal for race spenders. Allow noncommittee spenders at the race root, then follow only qualifying committee payers. Use the existing candidate pattern query and edition-wide counts for evidenced labels.
3. Compare full trace rows with the existing paired reader before and after withdrawal. On the committee-spender fixture, verify the exact contest total, restored pattern counts and original filing locators through withdrawal and release.

**Raised in advance.** Race roots can be ordinary organizations while profile trace roots must be committees. Keep the distinction in the shared traversal and compare both callers. Withdraw a cited funding assertion separately from the race filing so the labels can change while the independently filed race amount remains visible.

The first committee-spender check returned both lines and USD 121.25 in 8.875–9.978 seconds, while the qualifying context was absent before withdrawal and after release. On the retained mixed fixture, both the merged and revised funding query took five seconds and were cancelled inside the race receipt trace. The unfiltered label calculation also reached its deadline. The bounded label query returned both expected coded methods and the committee receipt label in 3.755 seconds.

The prototype restored the three receipt steps, original locators and expected labels in one 10.620-second HTTP request. Statement tracing measured 2.432–2.778 seconds for the bounded trace and 1.302–1.678 seconds for the candidate-first eligibility check. The combined label query reached the five-second deadline during withdrawal and after release. Its retry also pushed both HTTP requests past the deadline. Separate evidence and method counts matched on the same snapshot, but the four released label statements alone took 12.244 seconds. The reader prototype was reverted. Resume by preserving the race totals and receipt trace independently of the optional label calculation. Require the cold withdrawal and release checks to retain the exact method counts and locators before adopting a replacement. [Race scale results](operations/volume-test.md#committee-spender-race-check).

The next checkpoint gives the receipt trace and labels separate recovery within the same read snapshot. A cancelled calculation must leave the other section, both filed totals and their links intact. Reuse the measured receipt traversal and stop the race label read at its first deadline. Verify each cancellation through production HTTP, then repeat the cold million-transfer withdrawal and release check before changing status on the roadmap.

The race reader now recovers each optional calculation within its own savepoint. The production HTTP control cancelled each query in turn and verified the other context section, original spending links, total and edition. The shared traversal retains ordinary organizations at race roots and follows committee payers at later steps. The eligibility check looks for candidate coded filings before expanding outgoing funding details. A focused database test verified coded expenditure eligibility for an ordinary spender through withdrawal and release.

On the mixed million-transfer fixture, the cold original and withdrawn requests took 10.173 and 7.448 seconds and returned exact label counts and original receipt locators. The two cold release repeats took 16.131 and 14.561 seconds. Both retained the USD 121.25 total, both spending lines and the receipt trace with its original locators. The label query reached the five-second deadline and the page marked it unavailable without retrying. Forcing a hash plan on the disposable database still produced deadline misses, so the reader keeps its existing label plan. The remaining work is cold label availability after release. [Race scale results](operations/volume-test.md#committee-spender-race-check).

The compiler now reads race labels from the complete edition index, avoiding a repeated statement cancelled after 340 seconds. An index without complete label coverage keeps the existing source query. Both paths apply the race filing and assertion rights checks. The small production HTTP fixture matched the compiled and live race text, evidence links and controls with and without a restricted filing.

The released million-transfer edition published in 1125.825 seconds. The cold race page opened in 1.432 seconds with USD 121.25, both original spending lines, all three receipt steps and scope counts of 10,001, 1 and 1. All three timed requests passed the three-second budget at 0.068, 0.057 and 0.054 seconds. [Published race results](operations/volume-test.md#published-committee-spender-race).

Three isolated cold live release requests restored all three counts and citations. The label statement ran in 4.149–4.631 seconds, leaving less than a second before cancellation. A statement plan showed the single-source receipt calculation sorting nearly one million candidates, and higher working-memory controls did not give a consistent improvement. Reproduce the earlier deadline misses under controlled reader or rebuild load before changing the shared calculation. Require exact withdrawal and release counts, filed totals and receipt locators from each snapshot. [Live race recheck](operations/volume-test.md#isolated-live-release-recheck).

The controlled reader trial reproduced the five-second label cancellation in all six race requests, both in isolation and with homepage and formation-ledger work overlapping the active label statement. All six opened with USD 121.25, both filed spending lines, their original locators, and the receipt trace. An additional first cold request exceeded the HTTP test client deadline after the receipt statement was cancelled. A first request on a second copy returned the exact released labels and citations in 11.632 seconds. [Controlled race results](operations/volume-test.md#controlled-live-race-label-check).

Nested plans found that the shared entity-redirect function reused a plan prepared with merge joins disabled after either the receipt trace or the eligibility statement. Migration 114 keeps merge joins available inside that function. All eight production requests returned exact labels, spending totals, and receipt locators through withdrawal and release. Labels ran in 2.277–4.470 seconds on both URL forms with and without overlapping readers. The first released request on a fresh copy returned the same citations. The page still took 7.143–11.060 seconds live. [Redirect plan and verification](operations/volume-test.md#stable-entity-redirect-planning).

Both live race pages retained the filed total, current receipt citations, and exact labels during the rebuild's filing-attribute scan. The two label statements took 2.797 and 2.877 seconds. The released build completed in 722.939 seconds. Its compiled race opened in 1.169 seconds, with exact totals and citations, and passed all three timed requests under the three-second budget. [Rebuild comparison](operations/volume-test.md#race-reads-during-publication).

**Raised in advance.** Section 4.5 uses federal filing guidance to explain general uses. Qualified legal review of the public wording remains due at deployment. Before §4.6 imports any Schedule E lines or candidate records, extend the prepared FEC terms record and verify the permitted fields. Synthetic contest fixtures can exercise candidate identity, support or oppose, and reconciled totals.

**Raised in advance.** Verification of §§4.1–4.4 triggers a proposal for the optional selection-context panel. A selected filing could show its dated interval to an official event, participants shared on cited filings, a quoted objective, and which coverage fields are missing. Each statement would use a fixed template and link to its filing. Timing and matches would carry the existing interpretation limits. Implementation requires a separate scope decision. The next sequential checkpoint after synthetic race pages is §4.7, the public entry point.

The first hosted race run passed the contest cases but failed the mobile keyboard-zoom case. Zoom out was still disabled after Space. The test had checked the mobile toggle with an immediate visibility probe and sent Space to the document. The corrected test waits for the pinned URL, checks the mobile toggle, and verifies visibility and keyboard focus before exercising both zoom directions. Six local mobile repetitions passed. The [required hosted rerun](https://github.com/endsandmeans/platform/actions/runs/47608177315) passed in 17m50s on commit `911106d`. [Original CI log](https://github.com/endsandmeans/platform/actions/runs/47606374465).

### 4.7 Public entry verification

The homepage opens on the public reader. Choose a race, open a payment at its assertion or original source field, or open a filing pattern to list the organizations and underlying records. The research register remains one click away. Existing ranked and filtered URLs keep their original scope. The official reader exposes the catalog and the research register. Synthetic examples stay in the demonstration reader.

The campaign-free paired fixture contains two independently authored structures. A second implementation enumerates every eligible transfer pair, uses decimal amounts, and compares its selected assertions with the production HTML. The pass-through count opens a four-organization ledger. Source suppression, index invalidation, and evidence links have separate checks. Each case uses the same admission rules for every organization.

The native verification used `source .local/native-review/environment.sh && make DB=native test`. It passed 77 database tests, 26 UI tests and 236 production browser cases (52 official, 180 synthetic and four unavailable). The initial campaign-free research register exceeded its SQL deadline while expanding detailed attributions before limiting the page. The reader now selects the original ordered IDs first, then loads attributions only for those rows. The shared-URL check preserves the keyboard fragment while comparing the canonical document URL.

On one million transfers, the three published homepage requests took 1.822, 1.912 and 1.817 seconds after a 3.957-second cold request. A withdrawal invalidated the published page. The current edition, race selector and research link remained available in 12.893 seconds. The reader omitted the withdrawn payment and showed an unavailable notice for the timed-out calculations. The combined benchmark and withdrawal command repeated the result: the slowest timed request was 1.353 seconds and the withdrawal response took 12.067 seconds. The [volume report](operations/volume-test.md#synthetic-public-homepage) records both runs and the repeat command. The Addendum 3 report is kept privately.

**Raised in advance.** A high-volume edition with many currencies or qualifying organizations can make a complete selection expensive. Before expanding a real edition, reproduce the largest expected currency and committee populations, including withdrawals, against the existing route budgets. The public route uses the published snapshot only when it can reproduce the full visible result. The research register reads its original ledger independently.

#### Homepage availability after withdrawal

The live chain query materialized every documented transfer before ranking the two displayed pairs. The live pattern query built the full population before discovering that it contained no qualifying organizations. Both reached the five-second statement deadline on the million-transfer fixture.

The reader now walks indexed dates to find the latest qualifying outgoing payment, then walks indexed amounts to find the first two qualifying payments in its 365-day window, separately for each currency. The current funding reader admits both steps and supplies the citations. When the unfiltered synthetic edition has neither a committee nor an admitted coded expenditure filing, the pattern ledger can return zero counts without calculating the entire population. Readers with possible matches retain the registered calculation and its edition-wide counts.

The campaign-free paired production run matched the published and live homepage and independently reconciled the new payment links after withdrawal. Database tests matched the published ranking in CAD and GBP and retained noncommittee labels when a coded filing qualified. The million-transfer fixture retained all four expected payment links with their original filing locators and all five zero counts in 6.117 seconds before rebuild and 5.145 seconds during it. The old shared URL refused the stale edition. The replacement edition returned the same verified result in 0.928 seconds. The three warmed published requests took 0.646–0.735 seconds against the three-second budget. [Benchmark and load limits](operations/volume-test.md#live-ranking-and-pattern-eligibility).

One desktop-dark filing navigation reached the assertion deadline while the compiler and the full production suite ran together. The link received the click and the destination returned HTTP 200 headers. The response was still open when the assertion expired. The same desktop-dark case passed by itself and in the full browser run after the compiler finished. The standard hosted suite remains the merge gate.

The [post-merge check](https://github.com/endsandmeans/platform/actions/runs/47708946363) reached the same assertion deadline. The destination committed and its HTTP 200 response finished 4.985 seconds after the request started. The check now waits for the selected URL before checking the panel wording and following the source citation. Navigation and the rendered content each retain the standard assertion deadline. The corrected case passed twice in each desktop and mobile theme.

**Raised in advance.** The latest qualifying chain date determines the ranking window. An indexed candidate can be held, withdrawn, superseded or lack an earlier receipt. Continue past those candidates before selecting the date or a ranked payment. Keep the full registered pattern calculation when any organization can qualify.

#### Sparse chains and qualifying pattern populations

Use the following checkpoints on a separate disposable synthetic fixture.

1. Generate one million dated USD transfers, with two eligible payment pairs and 9,999 committee recipients funded by a single documented payer each. Verify the expected payments and organization population directly from the authored records.
2. Time the live chain and pattern calculations independently at the ordinary reader deadline. Open the production homepage without a publication receipt and check whether it can display the filing links and exact count. Record unavailable calculations as failed availability checks.
3. Record the measured boundary in the roadmap and volume report before proposing any further reader changes.

**Raised in advance.** A dense fixture can find two eligible pairs in its first candidate batch. This fixture separates large search cost from the number of displayed relationships. A large positive label count exercises the full calculation that the empty-population check skips.

The production homepage returned HTTP 200 in 12.538 seconds and marked both calculations unavailable. The chain lookup faced 757,474 candidates before reaching the most recent qualified pair. The independent committee count, eligibility probe and full pattern query also reached the reader deadline. The benchmark records the failure separately from the successful dense fixture. [Stress results and reproduction](operations/volume-test.md#sparse-chains-and-qualifying-pattern-populations).

1. **Sparse chain repair verified.** The reader keeps the indexed first batch and narrows subsequent candidates to senders with a raw incoming funding claim under current redirects. Current funding admission still decides whether both payments qualify. The live query returned both independently ranked pairs in 2.503 seconds on one million transfers. Production HTTP showed four payment links, and all four original filing locators resolved. The redirect test verified a chain that appears after an approved merge and disappears after the split.
2. **Pattern count repair verified.** The unfiltered reader can prove that only the single-source committee label can qualify when the filed input has no relevant calendar, expenditure or contributor records. If each potential committee and currency has one possible organization payer and complete nonnegative amounts, one current positive receipt proves the 100% share. The full registered calculation still handles other inputs. The reader matched all 9,999 expected organization IDs in 2.953 seconds on one million transfers. The production homepage showed all five counts and the two ranked chains. The linked ledger opened its first 25 organizations in 4.707 seconds and resolved an original filing locator.

**Raised in advance.** The raw chain filter can keep candidates ruled out later by review, withdrawal, dates or original currency. Keeping an extra candidate affects work size. Dropping an eligible candidate changes the ranking. Pattern totals count distinct organizations across original currencies and must use complete admitted receipts, including contributor records when the reader admits them.

Withdrawing the first positive witness preserved 9,999 matches through another admitted receipt. Withdrawing every receipt into the only intermediary removed both chains and reduced the count to 9,998. Releasing those receipts restored both pairs and the original count. [Million-transfer results and coverage](operations/volume-test.md#sparse-chains-and-qualifying-pattern-populations).

A cold dense-fixture page omitted the chains. An isolated reader returned the correct pairs in 4.443 seconds, with each indexed batch reopening admission for outgoing payments and receipts. The shared admission pass restored the four dense-fixture payment links and all original filing locators. The live page returned in 6.053 seconds with five zero counts.

The final sparse run took 2.013 seconds for chain ranking and 2.656 seconds for the complete 9,999-committee count. The production homepage returned both results in 8.047 seconds. The first cited ledger page opened in 5.760 seconds. The final withdrawal and release run repeated the same changes in chain and pattern availability.

#### Mixed-method volume checkpoint

1. Add an opt-in, authored million-transfer profile. Keep the sparse funding population and add disjoint calendar and coded expenditure cases for all five methods. Independently verify the dates, payer amounts and original filing locators.
2. Measure the live homepage and registered calculation with the ordinary reader deadline. Compare visible counts with the fixture expectations. Check a positive pattern ledger and its original filing when the reader returns the counts.
3. Withdraw the coded expenditure and confirm that the expected multi-step and pass-through cases disappear. Record measured availability, citation coverage and any failed checks before changing the reader.

**Raised in advance.** A coded expenditure or a qualifying calendar filing moves the homepage onto the full registered calculation. An unavailable count must stay unavailable instead of reading as zero or retaining a value from an earlier edition.

The 19-transfer control matched all five methods and verified the loss and return of the two expenditure-based matches. The full live computation reached the five-second deadline on one million transfers before and after withdrawing the coded filing. Both pages reported unavailable counts. The final run opened their ranked payment citations and verified removal and restoration of the coded locator. Earlier filing requests intermittently reached the directory query deadline, including the first request after release on an isolated run. [Mixed-method evidence and repeat command](operations/volume-test.md#mixed-method-homepage).

The next reader checkpoint is to measure exact counts separately from filing evidence assembly for mixed methods. Verify the five counts, the expenditure withdrawal and the selected ledger citations against the same control before replacing the full live calculation. Exercise the source-specific directory query immediately after changing an edition to reproduce the separate filing timeout.

#### Mixed-method count and filing timing

1. Compare an unfiltered count-only prototype with the registered results on the small mixed fixture, including the expenditure withdrawal.
2. Time the same prototype on the owned million-transfer fixture. Use the normal five-second deadline for the availability result and one bounded diagnostic run for exact counts and stage timings.
3. Measure the coded filing request immediately after each edition change. Retain the current live calculation until an alternative verifies the counts and citations within the required limits.

**Raised in advance.** Removing evidence arrays can reduce sorting and output work while leaving the cost of admitting and grouping the whole filing population. Record those costs separately before choosing where to narrow the reader.

The count-only prototype agreed with the registered results on the 19-transfer control, including withdrawal and release. On one million transfers it reached both the five-second reader deadline and 90-second diagnostic deadline before and after withdrawal. Looking up the admitted transfer by assertion took 1.577 seconds. The expenditure diagram reached the deadline even when filtered to the coded filing source. The separate production filing checks returned HTTP 200 through withdrawal and release with the expected locator changes. [Count and filing timings](operations/volume-test.md#count-only-and-directory-probe).

Carry the next reader checkpoint forward with candidate selection before full admission. Start with the calendar organizations and assertion keys from coded filings, then compare exact counts and selected ledger citations against both fixtures before changing the live homepage.

#### Mixed-method assertion candidates

1. Select outgoing formation claims, incoming election claims, and coded expenditures with their possible receipt paths before admitting transfers. Certify complete single-payer buckets from a positive admitted witness and check all rows in ambiguous buckets.
2. Compare populations with the registered methods on small fixtures. On the million-transfer fixture, check all five exact counts and trace selected citations to their original locators before, during, and after the coded withdrawal.
3. Measure the five-second reader deadline separately from diagnostic completion. Keep public queries on their current implementation until the measured candidate query and ledger pass.

**Raised in advance.** Raw candidates can include superseded, challenged or withdrawn filings. Resolve both endpoints and apply current admission before using candidates as evidence. One keyed positive receipt only certifies a bucket with one possible complete payer and no separate contributor input. Multi-payer and contributor buckets require exact totals.

The prototype matched registered counts and citation pointers on both small controls. On one million transfers, the candidate query gave the five exact counts and selected evidence in 4.410, 4.738 and 4.520 seconds before withdrawal, during suppression and after release. Withdrawing the coded assertion removed just the multi-step and pass-through matches. The reader resolved six, five and six distinct basis locators in those states. The combined locator query exceeded even a diagnostic deadline in an earlier run. [Candidate and filing timings](operations/volume-test.md#candidate-first-mixed-patterns).

The timing and reader integration checkpoints below cover the unfiltered synthetic path. Filtered and published-edition routes retain their existing queries.

#### Mixed-method timing headroom

1. Time isolated and overlapping count and ledger reads against the five-second reader deadline. Verify the first 25 ledger organizations and their complete receipt pointers against the fixture.
2. Fetch ambiguous buckets and replacement witnesses by recipient. Share organization classification and calendar inputs from the current attributes. Check every displayed value and repeat the coded withdrawal and release.
3. Before wiring the candidate path into the live reader, check role separation and cursor ordering. Exercise the production homepage, the ledger, and original filing links using the ordinary reader login through withdrawal and release.

**Raised in advance.** The previous candidate query sometimes completed in isolation and still timed out when a count and ledger ran together. Keep the five-second deadline. Scope work memory to the candidate read and measure the same overlapping workload when validating a database reader wrapper.

The previous query timed out in all four overlapping reads. The revised query completed both overlapping pairs in 3.655–3.726 seconds and matched all 2,500 receipt pointers in each returned first ledger page. That probe used a no-login lookup role and received page IDs from the fixture oracle. [Overlap measurements](operations/volume-test.md#mixed-pattern-count-and-ledger-overlap).

#### Live mixed-method counts and pattern ledger

The guarded reader routine avoids planning contributor projections unless contributor lines exist. It returns a complete population count and cursor, then loads citations for the selected page in the same snapshot. The official login receives no synthetic results. The first two committee pages matched 50 organization IDs and 5,000 assertion-to-filing links on the million-transfer fixture. [Live reader measurements](operations/volume-test.md#live-mixed-pattern-counts-and-ledger).

The next scale checkpoint measures these live reads while the synthetic edition compiler is active. Withdraw the same coded expenditure before starting the build. Verify the changed counts and filing locator during the build and after publication, then release the claim and check that the reader restores its counts and locator. Measure compiler time separately from reader availability.

**Raised in advance.** The compiler still calculates the full population and can compete with interactive queries for I/O. Test concurrent availability on the disposable fixture before changing the compiler or the publication path.

The live homepage and coded filing passed while the compiler streamed records. During the full pattern calculation, a concurrent formation ledger reached the five-second database deadline. The ledger now selects its method before projecting and the homepage shares successful counts by edition. Both overlapping pairs passed with that edition populated. The cold homepage and ranked-chain timeouts observed during the compiler's full calculation remain open. [Concurrent evidence](operations/volume-test.md#concurrent-reads-during-mixed-edition-compilation).

Three subsequent cold starts on the revised reader passed while the compiler's pattern calculation was active. The compiler reached the 900-second trial limit without publishing an edition. Releasing the expenditure restored the expected live counts and filing locator after the run stopped. [Cold reads and compiler outcome](operations/volume-test.md#concurrent-reads-during-mixed-edition-compilation).

#### Mixed-edition evidence batches

1. In a disposable synthetic database, compute the complete qualifying population once and verify its five counts. Time evidence batches of 25, 250 and 500 organizations under the same read-only snapshot.
2. If batches scale, assemble evidence for the complete sampled population. Verify method membership, observed values and filing pointers against the registered methods on small fixtures and against original records on the million-transfer fixture.
3. Before changing the compiler, account for its stricter redistribution and citation checks. Compare elapsed time and evidence size with the stopped full calculation, then repeat publication and the concurrent reader checks.

**Raised in advance.** Evidence batching can repeat the same global population work or change a method's scope count. Reuse a single population per snapshot. Apply the existing compiler checks to every emitted filing and assertion.

The candidate probe found the complete population in 3.114 seconds. The 21 evidence reads took 57.538 seconds and matched the approved method memberships and authored single-source pointers. The revised compiler published the withdrawn edition in 633.207 seconds. The stored counts, compiled homepage and live reads during construction verified. The release invalidated the withdrawn edition and restored the live counts and coded locator. [Compilation and reader measurements](operations/volume-test.md#compiler-pattern-evidence-batches).

The first release rebuild reached the temporary-file ceiling inside organization comparisons. The revised comparison shares donor groups with the committee trace and separates numeric ranking from evidence. It matched the older comparison in four scopes under both reader roles. The million-transfer read completed at the previous disk cap using 128 MiB of work memory only for that cursor. The retry published the restored edition in 873.787 seconds. Its homepage opened in 2.601 seconds with the exact restored counts and ranked payment links, and the coded filing showed its original locator. Two concurrent cold homepage count reads still timed out inside receipt admission during the comparison.

Follow each of the five pattern links from the published homepage. Check the linked filing locators and reconcile the first two committee ledger pages with authored receipts. Before the reader fix, all five links returned HTTP 500. A positive compiled count sent the ledger to the original full-population query, which reached the five-second statement limit. Keep the method-specific query for a published edition as well as for a live-only edition.

The ledger check exposed a separate filing timeout when the cited registration source had one directory subject. The filing objective query joined the directory before it had resolved the current and archived objectives for that filing. The original query reached the five-second limit on that source. Materializing the two scoped objective inputs before the directory join returned in 1.674 seconds.

The restored edition passed all five linked ledger checks. Both committee pages matched all 5,000 original assertion-to-filing pointers. The other four ledgers matched their compiled evidence and opened the original payment and registration locators. [Published ledger results](operations/volume-test.md#published-pattern-ledgers).

The current receipt join alone admitted all 10,001 sampled committee witnesses in 0.540–0.844 seconds during compilation. Forcing per-assertion transfer lookups reached the five-second limit in all three attempts. Keep the existing join. The full count's cold cost includes current organization and registration projections, receipt bucket grouping, and admission. Measure those stages together before replacing the live query.

Two pairs of prepared cold reads reached the five-second limit at 32 MiB of query work memory during comparison compilation. Two more pairs also reached it at 64 MiB. The larger setting reduced temporary writes in isolation from about 137 MiB to 66 MiB. Moving the committee join before transfer expansion increased temporary writes in the isolated run and all four overlapping reads still reached the limit. Keep the current setting and join order.

#### Shared pattern registration scope

1. Compare registered attributes and the resolved registration projection under the pattern lookup role. Verify the current rows and original filing pointers before withdrawal, during withdrawal and after release.
2. Use the admitted organization and redirect sets already in the pattern query. Restrict the underlying registration projection to the lookup role.
3. Verify the production counts and filing links through withdrawal and release on the million-transfer fixture, then check the next compiled edition.

The read-only probe matched all 10,003 current registration rows on the million-transfer fixture and all 232 on the paired fixture. Withdrawing one formation attribute removed exactly one row and release restored it. Two controlled overlap pairs under the lookup role took 2.942–2.971 seconds with the shared projection and 3.582–3.637 seconds with the original. The original also passed these pairs. This comparison measures the database statements during the compiler's organization-comparison workload.

Both projections returned the exact live counts, all four ranked payment citations and correct coded filing visibility in all three states. The shared projection's count statements took 2.201–2.295 seconds and live homepages took 4.912–5.045 seconds. The first two committee pages preserved all 5,000 filing links. [Baseline and updated timings](operations/volume-test.md#shared-pattern-registration-scope).

During the corrected build's organization comparison, the homepage and formation ledger passed together in 8.663 and 5.284 seconds. The restored edition published in 525.785 seconds. The published homepage, all five linked ledgers and the restored filing locator passed. Both committee pages matched all 5,000 filing pointers.

#### Cold homepage and ledger during publication

The merged baseline `e6c67bf` passed 91 database checks, 27 UI checks and 236 production browser cases. [Hosted verification](https://github.com/endsandmeans/platform/actions/runs/47868507885).

1. Start the production reader with an empty process cache and request the homepage and formation ledger together while the compiler runs its organization comparison. Verify all five counts, ranked payment links and the ledger's original filing locators.
2. Repeat on new reader processes after withdrawing and releasing the coded expenditure. Verify both responses use the current edition and check the filing for the withdrawn or restored line. Measure request time with the five-second database statement limit in force.
3. If the concurrent reader misses a result, isolate the failing query before changing it. Repeat the same workload and verify the restored published homepage and ledger.

**Raised in advance.** A warmed homepage can hide a cold count timeout. Start a separate reader for each timed pair. Use the disposable synthetic database, restore the coded expenditure on exit and measure available space before starting a full edition rebuild.

The first cold pair reproduced the homepage failure after withdrawing the coded expenditure. The homepage returned in 13.933 seconds with neither the pattern counts nor the ranked payments. The formation ledger returned in 9.172 seconds and retained its registration citation link. The compiler comparison was active when the pair finished. The probe released the expenditure after the failure.

The traced repeat completed in both states and showed that ranking, count calculation and the formation ledger's two population reads dominated the request time. The initial failure had no statement trace. The revised funding query scopes source and identity admission to the candidate IDs and keeps challenge citations in scope. The formation ledger returns its already resolved evidence in the same call as its count and page. A separate probe that narrowed registration receipt sources matched the count but took longer, so the count query keeps its existing admission plan. [Timed controls](operations/volume-test.md#cold-homepage-and-formation-ledger-during-publication).

The revised million-transfer run retained all five exact counts, four ranked payments and both formation locators in the withdrawn and released reader snapshots. The production homepage and formation ledger took 12.662 and 6.657 seconds during withdrawal, then 8.113 and 4.164 seconds after release. The coded filing locator disappeared and returned as expected. After the released edition published, the corresponding cold requests took 1.749 and 3.447 seconds. The live tree and race consumer checks also retained their expected evidence and amounts. [Full verification](operations/volume-test.md#cold-homepage-and-formation-ledger-during-publication).

[Hosted PR verification](https://github.com/endsandmeans/platform/actions/runs/47873438367) passed 91 database checks, 27 UI checks and 236 production browser cases on `4e430ff`.

#### Organization profiles from published pattern ledgers

1. Follow a committee, a recent formation and a multi-step chain ledger entry into its organization profile. Isolate the reader statement that reaches its deadline.
2. On the disposable fixture, measure the affected statement with relationship IDs selected before joining expanded data. Verify the admitted order, payment fields and citation locators against the current reader on a smaller fixture.
3. Verify the full production profile and its adjacent links before changing the published reader. Repeat for a withdrawn and released relationship if the fix changes admission or documentation.

**Raised in advance.** A profile reads relationship evidence, transfer marks, pattern labels and peer comparisons. Check each on the same production path. Separate timings for an individual stage from evidence that the whole profile is available.

All three linked profiles returned HTTP 500 in 6.998–7.317 seconds. The first failing statement scanned the reader's relationship projection with the two endpoint filters and reached the five-second limit. The same statement reached the limit with only two or three candidate relationships. Supplying candidate IDs to the existing edge projection also timed out with and without relationship documentation.

Selecting the admitted page and loading its current transfers as one batch returned 50, two and three relationships in 2.917, 2.199 and 2.527 seconds. Looking up one current transfer at a time allowed the version check to scan broadly for each row. The prototype remains outside the reader while the full profile is under test.

The selected committee also hit the five-second limit in separate production-statement probes for transfer totals, diagram marks, pattern labels, peer comparisons and the receipt trace. Before wiring a replacement, check which fields the current synthetic edition can supply with the same scopes, signed amounts, complete source pointers and redistribution rules. Test the live reader separately when the edition is invalidated.

The relationship prototype matched all 22 published rows across eight paired profiles before withdrawal, 21 during withdrawal and 22 after release. A separate candidate-first totals query matched the authored signed amounts, record counts and representative filing IDs for three million-transfer profiles in 1.247–1.336 seconds.

The receipt-trace prototype loaded only the recipients reached at each depth. It matched all fields and filing pointers on the paired fixture before withdrawal, during withdrawal and after release, with 18, 16 and 18 trace rows. The first version reached the five-second statement limit on the million-transfer fixture while the compiler was active. Selecting admitted receipt assertion IDs without expanding their filing fields preserved the paired results and returned five trace rows with 104 verified filing pointers on the million-transfer fixture in 3.581 seconds during that build.

The existing feed representation omits 201 filing pointers across comparison fields shared with the three sampled profiles, and omits six other live fields. A separate local test index retained all 80,018 comparison rows and 3,050,012 filing pointers in about 353 MiB. It passed the current-edition and source-eligibility checks. Compressing each organization record reduced the index to about 105 MiB and verified a byte-for-byte round trip for all 20,002 organizations. The three indexed reads and decompressions took 0.146 milliseconds in total. Use full comparison evidence if that representation moves into the compiled reader.

The disposable implementation matched the original relationship page, signed transfer totals and filing-specific diagram fields before withdrawal, during withdrawal and after release. On the million-transfer fixture, it returned the three relationship pages and totals in 1.606–3.646 seconds. The bounded receipt trace took 1.266–2.026 seconds and returned all 104 verified filing pointers for the sampled committee. Focus comparisons matched four, three and four linked pairs, including their code citations and scoped base rates, in the three publication states.

The candidate edition published the complete comparison rows, compiled mechanism labels and diagram inputs in 543.614 seconds. The paired production profiles kept their filing links, thresholds, vendor counts, receipt traces and both disclosure dates. On the million-transfer edition the homepage, all five ledgers and the linked filing passed. All three profile links still returned HTTP 500 in 8.831–8.883 seconds. The failing statement had moved to the profile's source list. The dated disclosure query also reached five seconds in an isolated probe. Verify both directly before rerunning the complete profile check.

Using the reader's registered join order returned the committee's source list in 2.363 seconds with the original source set. The next production check reached dated disclosure and logged its five-second statement timeout. The disclosure plan spent 3.631 seconds resolving historical transfer facts and a further 2.216 seconds resolving registration and other typed entries. Compare each stage against the original results for chosen and current days, including amended amounts and withdrawn citations.

The separate dated disclosure reads used the same transaction snapshot. On the million-transfer fixture their combined execution took 3.661–3.780 seconds across six reads of three profiles on two dates. Withdrawing a cited source produced 100, 99 and 100 transfer facts across the original, withdrawn and released states. The difference matched the authored amount and locator. Separate disposable tests matched the canonical results for amended GBP amounts, filing and release clocks, source withdrawal and release. The official production research path and both paired synthetic cases passed their profile and filing checks. The restricted-source control passed on the standard demo fixture.

With the prior compiled receipt invalidated, all three million-transfer profiles reached the live diagram query deadline. Keep that condition open when reviewing the next compiled edition's results.

The replacement edition published in 565.771 seconds. All three profiles opened through the production pattern ledgers and matched 105 filing pointers. The committee, formation and chain profiles took 11.223, 10.887 and 12.035 seconds. Each kept the current edition and opened a cited filing at its original locator. All five homepage counts, four ranked citations, both ordered committee pages and the linked filing passed. These profiles exceed the earlier two-second target. Timings cover the three selected profile requests.

The next live diagram probe selected latest revisions from the assertion and transfer families that had amendments, then resolved the latest approval in one set. It matched the canonical currency cutoffs, transfer counts and selected payer denominator before withdrawal, during withdrawal and after release. The probe took 2.698–2.933 seconds across those states. The canonical query took 6.683–7.813 seconds with its diagnostic deadline extended. Verify amended, challenged and unavailable filings on the paired fixture before wiring the live diagram and exercising the later profile stages during a rebuild.

The wired live diagram reader matched the canonical results for amended payers and currencies, held and challenged lines, signed and unknown amounts, withdrawal and release. The official reader received no synthetic rows. With the prior receipt invalidated, the production query matched all 55 diagram marks in 2.420–2.536 seconds per sampled profile. The full pages reached the pattern-label query, where the broad live read timed out. Reuse the live pattern counts and bounded evidence pages only after checking their complete label fields against the organization reader.

The bounded pattern-label reads matched all fields and 126 evidence pointers across the three sampled profiles in 3.290–3.397 seconds per profile. They matched 20, 17 and 20 labels on the paired fixture before withdrawal, during withdrawal and after release. The paired production profile kept the same pattern and filing links after the compiled receipt was invalidated. The three million-transfer profile requests reached the peer-comparison statement, which timed out in each request.

Deferring comparison evidence until the requested organizations were selected returned all 22 attribute rows and 223 filing pointers, but reached the five-second limit. Reusing organization classes and redirects gave exact paired results of 88, 85 and 88 rows before withdrawal, during withdrawal and after release. The million-transfer baseline matched all 22 canonical rows in 4.240 seconds. The same probe reached five seconds after a source withdrawal. A revision that restricted numeric ranking to the requested peer groups matched the baseline in 4.190 seconds. Verify the withdrawn and released states and the overlap with compilation before wiring the comparison reader.

The next comparison reader computed receipts and spending from the already grouped donor amounts and assembled filing pointers for the requested organizations. It uses one comparison calculation for the standard and synthetic profile scopes. The synthetic scope matched 22 rows in 4.127, 4.045 and 3.800 seconds during the rebuild before withdrawal, during withdrawal and after release. The original comparison took 15.513, 15.059 and 14.421 seconds with a diagnostic deadline. The paired cases matched all fields under both reader roles with all dates and the funding filter. The bounded official reader matched all 24 rows and filing pointers in each of three scopes. Native API, accounting and profile regression tests passed.

With the prior receipt invalidated, the production profiles returned HTTP 200 in 17.943–21.568 seconds and each opened a cited filing. The diagnostic client allowed 45 seconds. All three exceeded the normal 15-second verification deadline, which remains in place. The database statement deadline remained five seconds. Measure the profile stages and test overlapping independent reads against one consistent database snapshot before changing request scheduling.

On the committee profile, the relationship and total read took 1.698 seconds, the source list 1.979, diagram and focus 2.710, labels 4.186, disclosure 3.764, comparison 3.533 and receipt trace 1.281. The parallel snapshot control kept both readers consistent across a concurrent withdrawal and used one connection per request when all six slots were occupied. During the rebuild its first two profile probes took 15.983 and 14.350 seconds, and the third reached the peer-comparison deadline. The prototype remains outside the reader. Reduce repeated source and admission work before retesting parallel requests.

The comparison edition published in 625.076 seconds. All three published profiles and their 105 filing pointers passed in 10.961–12.413 seconds. The homepage, all five counts, four ranked filing pointers and 5,000 committee ledger pointers passed. The preceding build took 561.561 seconds. The concurrent profiling and verification work differed across those builds, so the measurements do not isolate the compiler cost of the comparison change.

Reusing source IDs from the already-read profile records matched the original lists for the three million-transfer profiles, the six paired profiles and a separate unattached official-event filing through withdrawal and release. An order-reversed probe took 1.132–1.153 seconds for the reused source list and 1.795–1.851 seconds for the original. With that path wired, the published committee, formation and chain profiles took 11.170, 10.173 and 11.535 seconds. The same edition retained all five counts, all four ranked filing pointers, both 25-organization pages and the 105 profile filing pointers.

The paired production regression followed the unattached event filing from the profile's source list, observed its removal during withdrawal and opened it again after release. The bounded official profile and its source list also passed.

The dated transfer checkpoint keeps every eligible filing version in the synthetic edition. The reader selects the date against the publisher and site clocks, then keeps the latest admitted version for that date. Compare every amount and locator against the live query, verify the amended-date and restricted-source controls, then open all three ledger-linked profiles on the rebuilt million-transfer edition. Check the rebuild and published page budgets separately.

The scoped transfer-history probe returned 1,000,000 rows in 4.398 seconds. A local index prototype matched six chosen and current reads of three profiles. The indexed lookup and date calculation took 0.4–1.9 milliseconds. The live transfer statements took 1.757–2.058 seconds. The million-transfer fixture contains no per-transfer site release clocks or amended transfers. The paired and amended-filing controls verified dates, changed amounts and locators, including withdrawal and release on the paired fixture. Recompiling the exportable paired edition after an empty write reused all 18 history rows and preserved the edition file timestamp. The restricted-source edition omitted both the history and its coverage marker.

The prepared transfer-history edition published in 627.692 seconds. Its index grew by 286,638,080 bytes and contained all one million filing inputs. A separate live comparison matched all fields for 100, 99 and 100 committee transfer facts through withdrawal and release. Only the affected filing locator and amount disappeared and returned.

The production ledger check returned the committee, formation and chain profiles in 8.477, 8.386 and 9.756 seconds. All 105 profile filing pointers, five homepage counts, four ranked filing links and 5,000 committee ledger pointers matched. A separate HTTP check matched the chosen and current transfer values and original locators for all three profiles against the live reader. The published profile target remains two seconds.

The next checkpoint compiles registration history and typed filings from the same reader views used for dated disclosure. Verify the selected deadline, amendments and both filing clocks against the live reader. Exercise source withdrawal, restricted rights and redirected organizations with equally ranked filings. Record both full-page timings and the separate filing query timings.

The paired index retained 680 attributes and six typed filings. The selected profile matched all 14 live facts, including the deadline and source locators. Withdrawal removed all 14 facts from that profile's compiled inputs and release restored them. A separate production check matched two dated links to a typed event before withdrawal, zero during withdrawal and two after release. The check opened the cited filing before withdrawal and after release. The amended-formation test matched the prior value until the site release day and the revised value on that day. The restricted-source edition omitted both input tables and their coverage marker. An empty write reused the same compiled files. The redirect control produced one, two and one eligible filings for the same registration series before merge, after merge and after split. The profile uses the existing live selection during that tie so the cache cannot substitute a different filing.

The compiled registration edition returned the committee, formation and chain profiles in 6.794, 6.749 and 7.977 seconds. All 105 filing pointers and the homepage and ledger checks matched. A separate dated HTTP check matched 11 registration attributes and their locators. All three compiled detail statements took less than one millisecond at the reported precision. The million-transfer fixture had 50,007 attributes and no typed filings. The two-second published target and 15-second live verification deadline remain open.

The next source-list probe selected candidate filing IDs before expanding source metadata. The original display scan visited 120,002 source records. The candidate lookup used the source primary key and matched all returned fields. On the million-transfer fixture it took 0.517–0.546 seconds across three sampled profiles. The original took 1.245–1.256 seconds in the same probe. A wider control supplied up to 2,500 filing IDs and preserved the first 50 in display order. The paired source appeared before withdrawal and after release. Twelve bounded official source lists matched. Verify the shared profile and campaign entry paths through production HTTP before publishing the next checkpoint.

The candidate lookup passed the paired synthetic and bounded official production paths. The campaign kept four ordered filing links and the organization kept one, all matching the previous query and opening their cited filings. The published committee, formation and chain profiles returned in 6.095, 6.008 and 7.319 seconds on the same million-transfer edition. The homepage counts, ranked links and all 5,000 committee ledger pointers and 105 profile pointers matched. The source statement took 0.406–0.419 seconds in the timed HTTP requests. Its previous range was 1.126–1.181 seconds. The dated attribute and filing checks matched again.

Retest live profile availability with a committed source withdrawal and release while the edition compiler is active. Verify the affected amount and filing locator in the rendered comparison table, check whether the stale receipt is refused and measure the writer transactions. Use the unchanged five-second database timeout and record any full page above 15 seconds.

During the live profile check, the committee retained 100 transfer facts before withdrawal, 99 during withdrawal and 100 after release. All sampled rendered amounts and filing locators matched. Full profiles during the rebuild took 18.360–24.071 seconds with a 35-second diagnostic client. The suppression and release statements and commits each took 2.8 milliseconds locally. The compiler published its withdrawn snapshot in 649.198 seconds. The reader refused that receipt after release and served all 100 current facts in 16.900 seconds. Sampled free space on the local volume reached a minimum of 26,255,360,000 bytes, 10,035,200,000 bytes below the starting point while all local checks were running.

The first live pattern request can return population counts and the requested evidence in one statement. The combined probe matched all five counts and every filing pointer on the paired fixture and three million-transfer profiles. It took 2.512–2.669 seconds on that fixture during the rebuild. Computing the population and evidence separately took 3.754–3.915 seconds. Check cold requests, warm count reuse, the certified single-source path and the fallback after a statement timeout before publishing the change.

The production test issued one 2.707-second combined statement for the first live profile. The warm formation and chain requests reused those counts and loaded evidence in 1.152 and 1.190 seconds. All three opened a cited filing. Full page times were 23.928, 18.198 and 22.152 seconds during the corrective rebuild. All three exceeded the 15-second verification deadline. The paired production paths passed for a cold profile, a warm profile, a forced PostgreSQL statement timeout followed by separate reads, and a certified single-source edition. The official production path also passed.

The hosted run on PR #47 passed all 184 browser checks before its 25-minute job limit canceled the final HTTP suite. The workflow allows 35 minutes for the full verification. The next run finished in 19 minutes and 47 seconds with all required checks passing.

The corrective build published the released edition in 658.013 seconds. Its receipt matched the database snapshot. The restored homepage counts, four ranked filings, 5,000 ledger pointers and 105 profile filing pointers passed. The three published profiles took 6.885–8.244 seconds.

The next published profile checkpoint compiles the first 50 admitted relationships, their filing fields and the profile's signed transfer totals. Keep documentation age tied to the selected reading day. First prove the compiled relationship population matches the authoritative reader. Then verify exact fields, affected locators, signed and undisclosed amounts, the selected date and the normal live fallback. A disposable million-transfer prototype matched three profiles at two dates. It selected 499,956 relationships for 20,002 profiles in 35.301 seconds and used a 424,828,928-byte index. The sampled indexed reads and date calculation took 0.9–9.2 milliseconds. This is an extension of the existing synthetic compiler.

The released edition rebuilt in 647.899 seconds with a current receipt. It retained 499,956 relationship records and their diagram inputs, plus 20,005 signed totals grouped by organization, currency and direction. Its SQLite index grew by 371,683,328 bytes. The paired edition matched the full relationship, documentation and transfer fields at two selected dates. The signed and undisclosed control kept the unknown line while a negative line was withdrawn, then restored the exact signed total. The restricted edition omitted these records and the coverage marker. Paired and official production HTTP paths passed.

The published committee, formation and chain profiles opened in 5.458, 4.464 and 5.487 seconds. The production check matched all 105 profile filing pointers, all 5,000 committee ledger pointers, all five homepage counts and the four ranked filing links. A separate production check matched all 55 relationship age labels at each of two selected dates and opened the original filing at both dates. The traced age statements took 1–8 milliseconds from the compiled inputs. The two-second target remains open.

A comparison-first parallel snapshot prototype ran the formation and chain query sets in 11.567 and 12.242 seconds with identical results to the serial queries. The committee comparison reached its five-second statement timeout. Before wiring this scheduling change, resolve the committee failure and check reader slot pressure under concurrent requests.

A staggered trial started the comparison alongside the smaller overview reads and waited for it before loading relationships. All three query sets returned the same results as the serial control, in 15.215, 12.299 and 12.763 seconds. The overlapping serial controls took 20.226, 18.440 and 30.225 seconds. Compilation and other reads were active during these observations. The raw committee query set still exceeded 15 seconds. Keep the scheduling trial outside the reader until full HTTP requests and concurrent reader pressure meet the verification gate.

Two simultaneous live profile probes returned the expected results using their ordinary one-connection paths in 24.187 and 25.033 seconds. When both requested a second connection for the staggered trial, both comparison statements reached the five-second database limit. Keep the one-connection production path and test any further scheduling change under simultaneous requests before adoption.

The next compiled profile probe grouped exact identity, display attributes, current events and identifiers for all 20,002 million-transfer organizations in 2.219 seconds. The packed records occupied 9,170,181 bytes. A separate authored event matched every current field and its original locator. Verify the copied fields and their citation order across redirected profiles, ordinary overview pages and rights-restricted editions before adding the read path.

The paired overview preserved the filed identity, display attributes and identifiers in the reader's order. A filed event matched its source, text, date and locator. The rendered disclosure gave two links before withdrawal, zero during withdrawal and two after release. The active merge omitted both the old profile and the survivor with equally ordered fields from the index. The old URL opened the survivor through the live reader, and both URLs resolved to their separate compiled profiles after the split. The standard rights-restricted synthetic page and the official production HTTP path passed.

The released edition rebuilt in 668.551 seconds with all 20,002 overviews. The stored payloads occupied 9,584,001 bytes and increased the SQLite index by 11,489,280 bytes. The paired production check opened the compiled event and its source, and eight native data-edition, entity-resolution and filed-participant tests passed. The million-transfer committee, formation and chain pages returned in 3.244, 3.182 and 4.181 seconds with all 105 profile pointers, 5,000 ledger pointers, four ranked filings and five exact homepage counts. In a separate traced run the cold committee profile took 4.743 seconds and the two warm profiles took 3.519 and 3.916 seconds. All four overview inputs came from the compiled edition.

For the next checkpoint, reuse the compiler's admitted organization-to-filing membership before loading the profile's source list. Keep all typed source IDs and the existing first-50 order. A live probe using saved memberships matched all source fields on the paired fixture through withdrawal and release. The three million-transfer lookups took 0.010 seconds with saved membership IDs and 0.513–0.522 seconds with the live membership lookup. A 2,500-input control returned the same first 50 sources in 0.045 seconds. Check the document and attribution links through the production reader. The same probe matched the filing coverage and attribution values in a shared read. Verify changed coverage and attribution after withdrawal before caching those values.

The paired production reader kept exact source links and credit pointers. Withdrawing the latest synthetic filing moved the displayed coverage from June 1 to May 10, 2025, updated the credit citation and removed the attached event. Both the invalidated live reader and the rebuilt edition agreed. Release restored the date, credit and original event filing in both paths. The rights-restricted synthetic reader, redirected profiles and the official production reader passed their original paths.

The first million-transfer source rebuild reached the compiler's 2,040,000 KiB PostgreSQL temporary-file limit while sorting relationship payloads. The current edition remained available. The narrowed sort validated the full assertion population and serialized only the retained relationship fields. At the same limit it matched 499,956 relationship rows, 499,956 diagram rows and 20,005 totals byte for byte in 35.797 seconds. At a forced 64 MiB limit the relationship records and coverage marker stayed empty. An injected PostgreSQL limit after partial staging also kept production homepage, ledger, profile and filing routes available. Incomplete index records are now explicitly cleared because the compiler builds SQLite without rollback journals.

The full retry published a current receipt in 659.755 seconds under a 2,035,000 KiB temporary-file limit. It retained all 20,002 profiles and their 20,002 admitted attachment pointers. The SQLite index grew by 184,320 bytes. Sampled local volume use peaked 9,953,280,000 bytes above the start, with 6,717,440,000 bytes free at the lowest sample. The one-second sample includes the compiler and concurrent local checks.

The published committee, formation and chain profiles returned in 2.588, 2.590 and 3.537 seconds. The homepage returned in 0.120 seconds with all five exact counts and four ranked filing links. Both committee ledger pages matched all 5,000 pointers and the profiles matched 105 pointers. The selected filing opened at its original locator. The two-second published target remains open.

Four concurrent cold reads of the same million-transfer version took 1.941 and 2.215 seconds across two controls. Sharing only the in-flight calculation for the exact database instance, MVCC snapshot and day took 1.061 and 1.063 seconds and produced the canonical version in one calculation per trial. A source withdrawal between two snapshots proved that the old and new readers still return their own versions. Verify the production front page and profile paths and a failed shared lookup before wiring this change.

Two cold profile requests on the million-transfer production build took 5.035 and 5.467 seconds in the two controls and issued four canonical version statements per trial. With matching transactions sharing the pending statement, the same requests took 4.133 and 4.207 seconds and issued one canonical statement per trial. Both returned the current edition and linked filings. A controlled timeout in the shared calculation let the other reader retry through its own snapshot. The original reader received the timeout. A committed withdrawal forced separate version calculations for the old and new snapshots, and the following request retained the current withdrawn edition after the old request finished.

The complete production check matched all five pattern counts, four ranked filing links, 5,000 ledger pointers and 105 profile pointers on the existing receipt. The published profiles took 2.636, 2.554 and 3.483 seconds. The native suppression HTTP workflow exercised the one-calculation check and retained the older admitted records across the writer's withdrawal in its original snapshot.

The next profile checkpoint compiles the unfiltered committee receipt trace with the existing bulk reader. Compare shipping and bulk results for each currency, terminal step, signed total and filing locator. Verify withdrawal, release and roots whose merged current classifications are ambiguous. The paired probe matched 20, 16 and 20 steps through the three publication states. The million-transfer bulk query produced 10,003 steps and 999,998 filing pointers for 10,001 roots in 8.763 seconds. It matched each of the three sampled live traces. The packed test data occupied 49,604,510 bytes.

The production receipt control matched five, four and five trace steps through withdrawal and release. A null or negative USD amount preserved the unknown share. A self-transfer in EUR preserved the cycle label and its original filing. The filtered explorer returned its own exact citation set. Both live and recompiled responses matched. A merge with two active organization classifications kept the live trace, and the split restored both compiled traces. The standard rights-restricted synthetic reader and the bounded official reader passed.

The released million-transfer edition rebuilt in 681.458 seconds and retained 10,003 trace steps and all 999,998 filing pointers for 10,001 committees. The compressed trace payloads occupied 50,413,847 bytes and grew the SQLite file by 54,218,752 bytes. The sampled build and concurrent local checks used 10,280,960,000 additional bytes at peak. An empty write in the paired control renewed the snapshot and reused the same compiled index bytes.

The warmed million-transfer committee, formation and chain profiles met the two-second published target in 1.486, 1.431 and 1.709 seconds. All 105 profile filing pointers, 5,000 committee ledger pointers, four ranked payment filings and five homepage counts matched. The original filing opened at the expected locator.

The traced reader used compiled receipt records on all three cases. A separate cold committee read took 2.747 seconds. The two warm reads in that run took 1.863 and 1.429 seconds. Two concurrent cold profile requests took 3.032 and 2.984 seconds across two trials and shared one canonical version calculation each. The cold profile requests exceeded two seconds.

A separate live receipt probe prepared visible identities, redirects and organization classes once per trace. It reused those inputs at all three depths. It kept the same steps, original-currency shares and filing pointers through withdrawal and release on the paired fixture. The three million-transfer requests matched all 104 filing pointers. Their receipt statements took 1.689–2.404 seconds while the compiler was active. The original statements took 2.615–4.312 seconds in the same probe. Verify the assembled profiles and explorer with the live reader and its five-second statement limit before adopting the prepared trace.

The versioned live receipt lookup kept the same reader grants and access to the existing receipt calculation. The paired production explorer and organization paths retained all trace steps and source locators, including withdrawal and release. The official reader could not use the synthetic trace. On the one-million-transfer production build, the receipt statements took 0.727–1.137 seconds across the baseline and the profiles served during rebuild. Each completed within the ordinary five-second SQL statement limit.

The live committee profile showed 100 exact transfer facts before withdrawal, 99 after withdrawal and 100 after release. The reader matched the original-currency totals and every filing pointer. It followed the restored contribution to its filing locator. The withdrawal and release took 3.3 and 3.6 milliseconds from the statement through commit, an upper bound on lock wait. The two transactions took 8.4 and 11.0 milliseconds including the local connection. The three released profiles and the withdrawn committee profile returned in 18.123–21.860 seconds with a diagnostic client. They exceeded the 15-second live target. During those requests the comparison still used 3.770–4.041 seconds and dated filing details used 1.879–2.172 seconds. Check whether limiting typed filing-clock reads to the displayed organization preserves original evidence on both dates and reduces full live profile time.

The overlapping build finished in 714.294 seconds. The reader rejected its older receipt after the release and returned the current 100 exact facts in 16.798 seconds. The rebuild and concurrent local checks used 11,100,160,000 additional bytes at the one-second peak sample. The lowest sampled free space was 14,909,440,000 bytes. The released edition rebuilt in 692.802 seconds and matched all five homepage counts, four ranked filings, 5,000 ledger and 105 profile pointers. Its warmed profiles took 1.473, 1.745 and 2.002 seconds. The committee exceeded the two-second target by 0.002 seconds on that run.

Limiting the typed filing-clock reads to matching filing IDs and fact keys preserved all sampled rows. The three million-transfer cases took 2.561–2.636 seconds compared with 1.485–1.586 seconds in the same probe. The reader keeps the existing filing-clock projection. Selecting filings with objective reviews before expanding their records reduced the two sampled objective queries from 0.484–0.497 seconds to 0.017–0.022 seconds. The control matched the paired objective, event and typed filing rows through withdrawal and release. Production profiles and filings passed with the reviewed source selection.

The beneficiary filing exposed an existing live source failure on an authored paired fixture. Its filing clock query reached the five-second statement limit under the default join plan and the production route returned HTTP 500. The same query returned the two original filing clocks in 0.224 seconds with nested loops disabled and 0.153 seconds with the complete bounded reader settings. The live statement now uses the existing bounded reader. The paired production citation check opened the filing from both organizations, verified its original locator, hid the statement during withdrawal and restored it on release.

The live reader skips the beneficiary endpoint and filing joins when there are no beneficiary reviews. It preserved 23 paired statements across the two profiles, including a self-reference, and exposed none during withdrawal. On the million-transfer fixture the absence check fell from 0.368–0.412 seconds to 0.030–0.035 seconds. Dated transfers now reuse receipt admission for their current candidates and keep the original historical eligibility and clock calculations. The three million-transfer samples matched all 105 facts, amounts and locators. The original dated transfer queries took 2.011–2.661 seconds and the shared candidate took 1.456–1.507 seconds.

The production committee profile returned all 100 facts in 16.083 seconds before the rebuild, 99 facts in 19.137 seconds during withdrawal, and all 100 facts in 17.503 seconds after release while the compiler was still active. The released formation profile met the 15-second target in 14.915 seconds. The chain profile took 16.216 seconds. Concurrent committee and formation requests returned all their facts and citations in 18.952 and 18.984 seconds. Both parties' beneficiary links and the bounded official reader passed. The live comparison and the public mechanism calculation still account for several seconds each. Test exact peer values, scopes and evidence before changing the comparison plan.

An independent assertion review and another source withdrawal used two simultaneous write transactions during the same rebuild. Statement through commit took 6.9 and 2.1 milliseconds, and release took 2.6 milliseconds. No lock wait was logged at the one-millisecond reporting threshold. The committee profile still returned 99 exact facts in 20.218 seconds after withdrawal and all 100 in 18.792 seconds after release, with the original filing locator.

The overlapping rebuild finished in 702.883 seconds and used 10,444,800,000 additional bytes at the one-second peak sample. The lowest sampled free space was 14,704,640,000 bytes. The reader rejected the stale receipt and served the 100 released facts and their filing pointers in 14.217 seconds. Verify the restored published edition and keep the during-rebuild target open.

The restore stopped before compilation when the shared volume had 14,950,400,000 bytes free. After checking the 100 released facts and confirming the compiler receipt was stale, the restore removed the rejected synthetic files. The retry started with 19,374,080,000 bytes free and published the released receipt in 667.970 seconds. The SQLite index occupied 3,345,149,952 bytes. The restore used 7,577,600,000 additional bytes at peak, with at least 11,796,480,000 bytes free in the samples.

The pristine fixture check rejected the restored database after the concurrent review because it counted 1,000,001 accepted review events. The synthetic corpus still had one million transfers and one million assertions. The added review repeated the same decision and rule on one existing assertion. The follow-up check verified those exact corpus and audit counts, all five homepage counts, four ranked filings, 5,000 ledger and 105 profile pointers. The three warmed profiles took 0.860–1.127 seconds. A separate trace confirmed the compiled overview and receipt pointers on all three. The cold committee profile took 2.119 seconds and exceeded the published target.

The next comparison probe folded the current assertion and transfer input queries into the surrounding calculation. It matched the three million-transfer comparisons and the paired values, peer populations and filing pointers through withdrawal and release. On the million-transfer fixture it took 2.859–3.020 seconds against 3.332–3.631 seconds for the original query. Folding the review population too took 3.527–4.024 seconds. Keep the materialized review population. Applying the bounded plan to the existing event queries reduced the three million-transfer absence reads from 0.473–0.546 seconds to 0.001–0.010 seconds and kept the same paired event and filing locator. The same plan slowed display attributes to 0.660–0.738 seconds, so keep their current plan. Exercise the production comparison strip, signed values, recent filing and shared evidence links before adopting the two narrower plans.

The reader query owner returned 30 exact paired rows before withdrawal, during withdrawal and after release. The live comparison matched the original serialized rows in each state, including their citation order. The general comparison groups the same infrastructure pointers in a different order. The comparison checks reconciled the complete pointer set in both paths. The profile and filing event queries returned the same single dated event and locator before withdrawal and after release, with no event during withdrawal. Both statements reused the same reader transaction with separate statement names.

With the million-transfer compiler active, the two simultaneous original comparisons took 4.679 and 4.680 seconds. The two simultaneous candidate queries took 3.471 and 3.473 seconds and returned the exact same comparison rows, distributions and evidence. Verify both complete profiles and their original filing links under this load.

The production comparison and event changes kept all 100 transfer facts before rebuild, 99 during withdrawal and all 100 after release. The withdrawn and released committee profiles took 18.346 and 16.387 seconds during rebuild. The released formation and chain profiles took 13.863 and 15.120 seconds. Two simultaneous released requests returned the exact committee and formation amounts and evidence in 17.761 and 17.578 seconds. Their comparison statements took 3.569 and 3.514 seconds. The original release citation opened at its exact filing locator.

All three released profiles met the 15-second target individually when opened at their canonical links during the rebuild. The requests took 14.680, 14.483 and 14.422 seconds and returned the same 105 facts and filing pointers. Two simultaneous requests to canonical links matched the amounts and citations in 17.150 and 16.458 seconds. The simultaneous target remains open.

The overlapping compiler finished in 720.612 seconds with peak additional use of 10,076,160,000 bytes on the shared local volume. The reader rejected the older receipt after release and served 100 exact facts and filing pointers in 13.189 seconds.

The released edition rebuilt in 656.851 seconds. It returned all five homepage counts, four ranked filings, 5,000 ledger pointers and 105 profile pointers. Warmed profiles took 0.845–1.113 seconds. The separate cold committee request used the compiled overview and receipt trace and took 2.280 seconds, above the two-second target. Restore used 8,355,840,000 additional bytes at peak and had 11,796,480,000 bytes free at the lowest sample.

[The peer and event CI run](https://github.com/endsandmeans/platform/actions/runs/47819112782) passed 91 database tests, 236 browser cases and the production HTTP flows on commit `1696949`.

Tracing the simultaneous profile responses found a second admission pass for the diagram. That query took 2.818–2.826 seconds. Parsing the relevant response sections after receipt took 0.001–0.006 seconds. A shared transfer population reduced the three prototype comparison and diagram reads from 5.461–5.587 seconds to 3.375–3.436 seconds. Its comparison used the documented subset, and its diagram kept the complete admitted currency population. The paired amounts, peer values and original evidence matched through withdrawal and release. Two simultaneous shared queries matched both original outputs in 4.156 and 4.177 seconds. The next checkpoint wires this into the live profile and verifies complete concurrent responses, signed and missing amounts, citation locators and the separate reader fallback.

The live profile now passes both results from one reader transaction to the existing comparison and diagram owners. The paired production check matched the published peer ranges and filing pointers and followed an original payment before withdrawal and after release. The control verified that the evidence link disappeared during withdrawal. The published ranges retain decimal scale and the live ranges retain their compact display. The native control covered signed and undisclosed amounts, amendments, challenges and original currencies. A forced statement deadline rolled back the shared calculation and preserved the separate reads in the same snapshot. The official reader received no synthetic rows.

On the million-transfer fixture the shared query returned the committee's 100 exact facts before the rebuild, 99 during withdrawal and 100 after release. The corresponding entry links took 13.346, 16.092 and 14.450 seconds. The released citation opened at the original locator. All three released canonical profiles opened in 12.398–12.709 seconds on their own. The simultaneous canonical requests took 14.243 and 14.984 seconds in the first trial, then 15.076 and 15.537 seconds. The 15-second simultaneous target remains open.

Withdrawal and release took 2.7 and 2.6 milliseconds from statement through commit. PostgreSQL logged no waits at the one-millisecond reporting threshold. The overlapping build finished in 709.369 seconds. Peak additional use on the shared local volume was 11,182,080,000 bytes. It had 25,804,800,000 bytes free at its lowest sample. The reader rejected the withdrawal-era receipt and returned the current 100 facts and filing pointers in 12.121 seconds.

The released edition rebuilt in 682.916 seconds. It matched five homepage counts, four ranked filings, 5,000 ledger pointers and 105 profile pointers. Warmed profiles took 0.862–1.149 seconds. An instrumented repeat confirmed the compiled overview and receipt trace and measured the cold committee profile at 2.163 seconds. The restore peaked at 9,543,680,000 additional bytes with at least 15,400,960,000 bytes free.

[Shared transfer CI](https://github.com/endsandmeans/platform/actions/runs/47823765907) passed 91 database tests, 236 browser cases and the production HTTP flows on commit `d260f36`.

The current compiled cold profile still spends about half a second opening the focus-code view when the corpus has no such registration records. A same-snapshot candidate check returned the same 55 unknown comparisons on the million-transfer fixture in 0.046–0.048 seconds, down from 0.539–0.617 seconds. The paired coded controls retained the exact published code pointers and base rates through source withdrawal and release. The next checkpoint checks the guarded reader routine on the built app, exercises the existing date and geographic comparison scopes, and repeats the cold and concurrent profile timings.

The temporary routine returned the same 55 rows in 0.0375–0.0390 seconds on the million-transfer fixture. The original query took 0.5348–0.5560 seconds in that run. The coded fixture took 0.1184–0.1336 seconds with the routine and 0.1119–0.1130 seconds with the original query. Both matched exact code values, pointers and rates before withdrawal, during withdrawal and after release. The web query owner kept the edition-wide 10.0 percent rate, the one-day 20.0 percent rate and the separate geographic minimum-count outcome. The production profile regression follows the code's attribute anchor and checks its disappearance during withdrawal and restoration in the replacement edition.

On the million-transfer built app the committee returned 100, 99 and 100 exact facts before rebuild, during withdrawal and after release. The entry links took 13.145, 15.914 and 14.566 seconds. The first two simultaneous canonical requests passed at 14.215 and 14.730 seconds. The second pair took 14.733 and 15.415 seconds. Both matched all 102 exact facts and filing pointers. The slow withdrawal entry and simultaneous committee response keep the live budget open.

The withdrawal and release took 5.7 and 2.5 milliseconds from statement through commit. PostgreSQL logged no waits at the one-millisecond threshold. The overlapping build finished in 711.515 seconds and used 10,117,120,000 additional bytes on the shared local volume, with at least 12,124,160,000 bytes free. The reader rejected the stale edition and returned all 100 released facts and their filing locators in 11.716 seconds.

The released build finished in 662.984 seconds after removing a superseded synthetic edition for disk headroom. It matched all five homepage counts, four ranked filing locators, 5,000 ledger pointers and 105 profile pointers. Warmed profiles took 0.525–0.754 seconds. The traced cold committee request used the compiled overview and receipt records and met the two-second target at 1.767 seconds. The released build peaked at 10,076,160,000 additional bytes and had at least 12,124,160,000 bytes free.

[The focus-code CI run](https://github.com/endsandmeans/platform/actions/runs/47828583355) passed 91 database tests, 236 browser cases, and the production focus, citation and scoped denominator controls on commit `e660dca`.

The timed profile reads the filed attributes once for display and again for dated disclosures. The scoped probe selected the organization's admitted identity members and candidate filing IDs before expanding those attributes. A shared read matched both existing projections in 0.481–0.557 seconds on the million-transfer fixture. The separate original inputs took 1.457–1.740 seconds combined. The paired checks matched the complete display rows, clocks and locators through source withdrawal and release. The next checkpoint retains redirected identities, older cited revisions and rights decisions, then exercises the two production disclosure dates and the live latency budget.

The shared lookup supplies live synthetic organization pages when the compiled overview is absent. The dated disclosure reader uses its existing calculation with those filed inputs and its existing typed filing rows. The direct application check matched both disclosure dates through withdrawal and release. An injected statement deadline recovered the separate reads in the same snapshot. Tied inputs from merged aliases use the existing reader, which retains the predecessor's historical name. The ordinary public reader received no synthetic attributes.

On the million-transfer fixture the committee entry returned 100, 99 and 100 exact facts in 12.149, 14.455 and 13.147 seconds through withdrawal and release. All three individual canonical profiles took 10.884–11.220 seconds. The simultaneous entry links took 13.431 and 13.595 seconds. Two canonical pairs took 12.849 and 13.533 seconds, then 13.227 and 13.978 seconds. Each matched all 102 exact transfer facts and filing pointers. All timed live profiles met the 15-second target in this run.

The built app matched all 11 dated attribute values, filing pointers and original filing locators on the three profiles during the rebuild. The two writer transactions took 2.5 and 2.6 milliseconds from statement through commit. PostgreSQL logged no waits at the one-millisecond threshold. The overlapping compiler finished in 701.919 seconds, using an additional 10,199,040,000 bytes at peak with at least 11,878,400,000 bytes free. The reader rejected the old receipt and returned the current 100 facts and filing pointers in 10.573 seconds.

The released edition rebuilt in 650.860 seconds after a superseded synthetic edition was removed for disk headroom. Production HTTP matched all five homepage counts, four ranked filings, 5,000 ledger pointers and 105 profile pointers. Warmed profiles took 0.521–0.762 seconds. The cold committee request took 1.759 seconds and used the compiled overview and receipt records. The restore peaked at 9,994,240,000 additional bytes and had at least 11,960,320,000 bytes free. The live and published profile budgets passed on the exercised million-transfer fixture.

A separate compiled beneficiary probe packed 23 cited entries for two authored profiles. The same entries, locators and age evaluations matched at two selected dates before withdrawal and after release. No entries remained during withdrawal. The first bulk read exceeded five seconds with the default join plan. The compiler's fixed join order returned the complete paired inputs in 0.075–0.080 seconds. The million-transfer fixture contains no filed beneficiary entries. Its ordinary profile queries took 0.470–0.508 seconds to establish that absence before the review-presence check. A future compiled version needs to verify every displayed statement, self-references, original source navigation and the rights fallback.

#### Compiled beneficiary statements for organization profiles

1. Extend the current synthetic organization overview with beneficiary entries from the reviewed reader projection. Preserve both canonical endpoints, the filing order, the exact statement and the original locator. Keep the selected-day age calculation in the reader.
2. Compare the compiled and live production profiles at two selected dates. Exercise a statement naming the same organization twice, a statement with distinct endpoints, withdrawal, release and a filing permitted for local display only. Open the original filing anchor in each applicable case.
3. Compare the empty beneficiary path with the prior reader on the million-transfer fixture. Record the compilation and profile results before treating the checkpoint as complete.

**Raised in advance.** At compilation, require every included filing and canonical endpoint to be eligible for distribution. If any current statement for an organization is unsuitable for the index, use the complete live result for that organization. At read time, reject stale receipts and compute documentation age from the selected comparison date and the current age policy.

The synthetic overview now carries the reviewed statements when the publication covers them. The paired production reader returned 12 statements on one profile and 11 on its counterpart, with the self-reference appearing once. Both dates and the original filing anchors matched in the compiled and live readers. Withdrawal removed the statements, release restored them, and a display-only filing kept both profiles on the live path. A resource-limit test confirmed that an interrupted beneficiary scan leaves the complete live query available.

The million-transfer published profiles retained the live text, citation order, and absence of beneficiary statements with the beneficiary query removed. The cold committee profile still exceeded two seconds. The same-edition comparison reproduced a miss with the prior beneficiary reader and with the compiled reader. The edition lookup and subscription eligibility accounted for most of the traced request. [Beneficiary verification](operations/volume-test.md#compiled-profile-beneficiary-statements).

A current-receipt probe matched all 20,002 compiled organization IDs and names with the live subscription population. In the next checkpoint, test the compiled identity as the subscription input and retain the live lookup when a profile has no current compiled identity. Verify the subscription control, its destination, and the fallback through an export-rights change and withdrawal. Repeat the cold profile measurements before changing the timing status.

#### Profile subscriptions from the compiled organization overview

1. Reuse a current compiled organization's identity for its existing subscription control. Keep the existing live lookup for an unavailable overview and the filed assignments on source pages.
2. Exercise the production profile and its feed link before and after a receipt expires, an organization is withdrawn and released, and export rights change. Keep the public reader and the original link destination covered.
3. Compare fresh production readers at the same published edition on the million-transfer fixture. Verify the page text and citations, trace the subscription query, and record the cold profile timing before closing the checkpoint.

**Raised in advance.** The overview is eligible only if the compiler admits the name, type, and attached filing sources for distribution. The reader must validate the compiled snapshot before using the name. During timing comparisons, keep the receipt and fixture fixed so a scope change or a different published edition cannot explain a faster response.

The organization profile now takes its subscription identity from the current compiled overview when available. The paired production check matched the subscription destination across the compiled and live readers. A stale receipt sent the profile through the live path. When export was disabled the profile retained its locally displayable statements and dropped the subscription. Withdrawing the organization withheld the profile despite the saved overview. Release restored its subscription through the live reader. [Subscription verification](operations/volume-test.md#compiled-profile-subscription-eligibility).

All eight cold production requests matched on the same million-transfer edition. The compiled reader skipped the subscription statement and reduced the committee's two cold responses from 4.453–4.550 seconds to 3.362–3.372 seconds. The formation profile improved from 4.426 to 2.690 seconds and the chain profile from 2.106 to 1.500 seconds. The cold committee and formation targets remain open. [Subscription timings](operations/volume-test.md#compiled-profile-subscription-eligibility).

#### Cold synthetic edition from the publication receipt

1. Trace the canonical edition through its views and the redirect reader function. Check the inputs that can change without a data write, including the reading day and database time zone.
2. Accept the receipt edition only in a synthetic reader snapshot that admits the current compiler output. Test the canonical path with a missing, damaged or stale receipt, a different database time zone, a changed policy and a write that commits out of order. Keep the separate public reader and an older pinned snapshot covered.
3. Repeat the controlled cold profile comparison on one million-transfer edition. Match the page text, citations and links. Check that the canonical edition statement is absent when the receipt is accepted and record the timings and any remaining budget misses.

**Raised in advance.** A receipt can be newer than a reader that is already serving a request. The existing snapshot guard must reject that receipt even when the database has accepted the publication. The reading day remains an independent input to age and disclosure calculations. The receipt must also match the database time zone used when the compiler computed the edition.

The initial direct probe rejected the old receipt after withdrawal and release while the previously pinned reader retained its original edition. The receipt guard returned in 0.0003–0.0011 seconds. [Edition guard probe](operations/volume-test.md#published-edition-guard-probe).

The dependency audit covered the redirect function and all 31 tables that can change the digest. The synthetic reader now verifies the compiler receipt in the same transaction and requires its database time zone to match. A pinned production reader rejected a receipt built from a future snapshot and retained its old citations. A fresh reader saw the withdrawal. Missing and damaged receipts, a late commit, an age policy change and a registry change exercised the canonical fallback. The separate public reader returned its canonical edition. [Edition verification](operations/volume-test.md#cold-synthetic-edition-from-the-publication-receipt).

The four cold candidate requests on the published million-transfer fixture took 0.534–0.765 seconds. The four merged #66 controls took 1.786–2.293 seconds on the same edition. Every response matched the edition, page text, ordered filing citations and feed link. All candidate profiles met the two-second budget and skipped the canonical edition query. The live path keeps its separate 15-second budget. [Cold profile timings](operations/volume-test.md#cold-synthetic-edition-from-the-publication-receipt).

#### Evidence reads at volume

1. Read documentation dates from the selected claim's admitted filing references. Keep the same age policy, comparison day and role boundaries.
2. Compare complete evidence and filing responses through supporting sources, a challenge, withdrawal and release. Verify the public reader excludes synthetic evidence.
3. Compare cold production evidence requests to the retained million-transfer filing. Exercise the live path without a current receipt. Record any other statement that reaches the deadline before extending the change to a list of claims.

**Raised in advance.** The canonical evidence route can reach its statement deadline before yielding a row. Reconcile the candidate with the authored original in that case. Keep the existing admitted filing projection so a withdrawn reference cannot advance a claim's documentation date.

The selected-claim documentation query and named citation plan restored the evidence page on the million-transfer fixture without a current receipt. Two cold clones returned the evidence in 5.159 seconds each. Withdrawal withheld the claim and rejected its prior edition. Release restored the same filing and locator in the new edition. [Live evidence verification](operations/volume-test.md#live-evidence-from-a-selected-claim).

### Audit of existing surfaces

The documentation checkpoint passed `source .local/native-review/environment.sh && make DB=native test` with the existing application: 19 UI tests, 56 Python/database tests, 76 headless cases and six HTTP workflows. The production build passed. Node reported a console-color environment warning in the test workers. The supplied Addendum 3 matched the repository copy under `cmp`. These checks cover the existing reader. The public-layer acceptance checks and the incremental million-transfer measurements are pending.

| Component | Conflict with Addendum 3 | Revision or implementation checkpoint |
| --- | --- | --- |
| Homepage and discovery | The original homepage opened on ranked networks. | Section 4.7 opens on the public reader and preserves the ranked research view and saved URLs. |
| Claim templates | Version 1 renders individual relationships. | Section 4.1 added a separate versioned chain template and tested each cited token. The individual relationship templates retain version 1. |
| Fixtures | The original volume corpus had transfers and organizations, with no contest, candidate position or focus code. | Sections 4.2 and 4.6 added synthetic code assignments, contest rosters and filed positions. |
| Entity profile and ledger | The profile already loads stated objectives and entity transfer totals independently. | Section 4.4 reused the ledger and citation queries for the funding tree and reconciled each level. |
| Landscape | Expanded entries have a lower verification standard. | No expanded entry supports the four new decisions. Verify a primary source before relying on one. |
| Volume checks | The original harness covered home, profile, search and graph. | Funding tree, race selection, contest detail and the public homepage now have route cases. The research-register case retains its original three-second budget. |
| Publication governance | Earlier product documents deferred the first user and did not define the focus comparison. | Decisions, roadmap, founder actions, spec, methodology and standing instructions updated. |

**Raised in advance.** At 4.3, receipt windows can overlap. The method counts each cited payment once and compares it with all eligible receipts in its currency. The pre-deployment review covers the dominant-source clock and the use of explicit expenditure codes. At 4.4, keep different currencies separate when calculating a share. For high fan-out, preserve every filing through cursor pages with full-scope denominators and a link to continue from the recipient. At 4.6, distinguish an undisclosed funder from a contest with no filing in the edition.

## F2 incremental publication experiment

**Paused on 2026-12-04.** Resume here on `feat/session-1-data-foundation`. The completed [full-refresh prototype](decisions/2026-12-04-published-record-access.md) is at `33a5702`. Its four route budgets passed, but a withdrawal forced a 250.83-second rebuild and the live total exceeded the five-second statement limit.

The interrupted run generated and counted 1,000,000 transfers, 1,000,000 assertions, 1,000,000 accepted assertion reviews, 120,000 sources and 20,000 organizations. It stopped during initial projection construction. The disposable database and receipt were removed. Incremental maintenance is still at design stage. No concurrent workload ran, so there are no incremental availability, citation, writer-wait or disk measurements.

**Resume at checkpoint 1.** Start in [the projection builder](../scripts/publication_projection/prototype.py). Its statement trigger invalidates every cached view after any core write, and its refresh takes shared locks on all core tables. Reuse [the fixture generator](../scripts/volume.py) and [the existing citation and amount controls](../scripts/publication_projection/volume_controls.py). The existing `make DB=native test-volume-projection` command exercises full refresh. Add a separate opt-in entry point for the incremental workload and start it with a fresh disposable database.

1. Maintain affected filing and transfer rows in the writer transaction on a disposable synthetic database. Preserve the full reader for changes outside the supported write path.
2. Overlap independent filing imports and withdrawals with continuous, snapshot-consistent reader checks. Compare the reader's count and decimal total with an independent fixture calculation, then verify individual citations and the complete surviving population.
3. Record lock acquisition waits separately from transaction duration, sample database, temporary and WAL space during the run, and report any timeout, stale result or missing evidence before considering adoption.

**Raised in advance.** A missed dependency could leave a withdrawn record visible. Limit the first experiment to isolated funding filings and fall back on other changes. Concurrent commits can make a two-query comparison invalid. Compare expected and observed results in one database snapshot.

## F2 publication projection prototype

The indexed demonstration reader passed all four million-transfer HTTP budgets. The slowest measured home, profile, search and depth-two graph requests were **1.416, 0.824, 0.905 and 0.781 seconds**, respectively. All 16 pages returned usable results. The initial projection added 2.39 GiB. The full transfer total still timed out during invalidation. Keep the prototype opt-in. Larger real imports and deployment retain their existing gates. [Measurements and withdrawal controls](operations/volume-test.md#publication-projection-prototype).

1. Build a private indexed projection behind the existing reader contract. Preserve the authoritative publication rules and the original reader for comparison.
2. Compare reader roles, citations, money and withdrawals with the original. Exercise interrupted refresh, amendments and identity changes. Reject stale reads after a committed source or review change.
3. Run the same four production routes on the million-transfer fixture, with the original statement limit, sample sizes and budgets. Record build time, storage, write behavior and each result before deciding whether the prototype is suitable for adoption.

All three checkpoints passed for the disposable prototype. The final run (`source .local/native-review/environment.sh && .local/python/bin/python -u -m scripts.publication_projection`) exited 0. Withdrawing one filing removed ten transfers. The 250.83 s rebuild reconciled all 999,990 surviving citations and endpoint pairs, and the total fell by exactly USD 0.65, from USD 404,088,767.30 to USD 404,088,766.65. During invalidation the full total exceeded the five-second statement limit. The next experiment is incremental maintenance under concurrent writes, measuring total availability, writer waits and peak disk usage.

The complete `make DB=native test` gate passed after migrations 060 and 061. It checked 514 UI pointers and 39 metric definitions, ran 19 UI and 56 Python/database tests, built the production app and passed 76 headless cases and six HTTP workflows. The projection parity suite checked all three reader roles, exact citations, totals, amendments, held reviews, a withdrawn challenge, term removal, merge and split, refresh rollback and a competing writer. The scoped official test record was fictional. An additional projected HTTP run exercised suppression, release, evidence navigation and identity changes. The retained local reader counts and edition stamps matched the pre-prototype receipt.

The first complete indexed route run returned 16 successful pages. Its slowest requests were 5.849 s for home, 1.531 s for the profile, 2.724 s for search and 1.912 s for the graph. Home and search missed budget. The final measurement used the same full fixture and reader settings with the default ranking and narrower search rows projected separately. A different search engine or incremental publication design would be a separate experiment.

**Raised in advance.** A privileged refresh can admit the wrong records. Build as the intended reader, guard every read by its role, and check the other roles independently. Refresh racing with withdrawal can restore older evidence. Serialize refresh with writes and test both commit and rollback. A graph can still scan every eligible edge even with an index. Inspect the real route and preserve its fanout, order and citations when narrowing the query.

## Active plan under Addenda 1 and 2

[Addendum 2](addenda/002-product-definition-trust-and-exposure.md) controls the order of work and supersedes the terms and decision timing in [Addendum 1](addenda/001-foundations-and-source-terms.md). Earlier verification records below describe the pre-addendum baseline. PR #1 merged through network export. Subsequent commits are on the same feature branch. Addendum 2 supersedes the earlier blanket hold. Prepared terms permit the retained, bounded government samples on the loopback reader. Keep deployment and real exports closed. All committed examples and fixtures are synthetic.

### Current sequence and audit under Addendum 2

Addendum 1 was present. Its item 5.1 was complete at `a194db3`. No other foundation item was in progress when Addendum 2 arrived. The following checkpoints record the delivery order and distinguish local evidence from open gates.

| Item | State | Existing behavior and required revision |
| --- | --- | --- |
| Revised local terms gate | Done | Distinguish prepared government samples from public deployment and distribution. Preserve the sampled rows and drift flags. |
| 4.1 Computed networks | Verified | Homepage ranks documented connections without a campaign. The network ledger uses its displayed endpoints, filters and currency. Campaign pages require a source declaration. |
| 4.2 Objectives | Verified | Exact quotations, publisher codes and distinct disclosure states share one governed profile/source component. Search links a literal match to its source entry. |
| 4.3 Outcomes and beneficiaries | Verified | Profiles show dated official events with a timing notice and source-classified beneficiary statements. Historical source entries retain their citations. |
| 4.4 Computation boundary | Verified locally | The required computation gate checks runtime dependency declarations, lockfile entries, product code and registered publisher paths. Every HTTP redirect is checked before it is followed. |
| Addendum 1 §§5.2–5.16 | Implemented and checked locally | The original reader missed all four scale budgets. The indexed prototype met them with a current projection. Availability during updates remains open before scale. |
| 5.1 Source selection | Verified locally | [Provisional criteria and two source assessments](source-selection.md). Methods & coverage distinguishes collection limits, reporting differences and absent evidence in both readers. |
| 5.2 Reconciliation | Verified locally with an unavailable historical archive control | Importers store scoped exact comparisons, backfill retained evidence and expose failed controls at affected totals. [Three receipts and archive drift](data-sources.md#publisher-control-results). |
| 5.3 Last documented | Verified locally | All relationship surfaces share source precision, the comparison day and the registered 730-day threshold. See the verification below. |
| 5.4 Shared views | Verified locally | Canonical links pin the available edition, source-age day and destination scope. Captions retain context in print. Withdrawals invalidate old shares and synthetic downloads. |
| 5.5 Independent review preparation | Prepared and tested locally; independent review open | [Worked ledger, schema and template review](review/accounting-schema-and-claims.md), generated accounting checks and a private draft disclosure. |
| 6.1 Repository artifacts | Verified locally and on [the merged main commit](https://github.com/endsandmeans/platform/actions/runs/47674013688/job/146159471506) | [Staged and historical object checks](operations/repository-artifacts.md) detect research data and dumps. The required workflow runs the historical check. |
| 6.2 Continuity | Default-branch protection verified on 2026-12-07 | [Ownership and recovery](operations/continuity.md) records effective rules. Follow the [owner verification procedure](founder-actions.md#account-continuity-procedure) for private controls. |
| 6.3 Cost | Measured and estimated | The cost estimate is kept privately. [Public synthetic volume measurements](operations/volume-test.md). |
| 6.4 Election publishing | Uniform methods documented; counsel open | The methods apply throughout the cycle. The founder register records counsel before any public deployment and before seeking charitable status. |
| 7.1 First user | Decided in Addendum 3 | The general public is the first audience. The race page and funding tree are its first workflow. |
| 7.2 Landscape | Reviewed | The landscape review is kept privately. |

The December 4 addenda review is kept privately.

### Review checkpoints

1. Verify the integrated feature branch with native PostgreSQL, the production build, both reader modes, and the staged and historical artifact checks. Exercise the retained official sample independently of generated test databases.
2. Reconcile the implementation with both addenda and specification §38. Record the differences between the bounded reader, the million-transfer fixture and the hosted baseline. Preserve the four failed scale measurements.
3. Assemble the addenda report and PR for the existing branch. Keep source expansion, public launch, owner settings and the first audience at their stated triggers. A local or hosted test cannot substitute for the independent human review.

### Raised in advance

| Requirement or risk | Trigger | First step |
| --- | --- | --- |
| The original million-transfer measurement predates source receipts and editioned reads. | Before handing off the private cost estimate | Reran all four routes on the current fixture. All 16 requests returned HTTP 500. [Results](operations/volume-test.md#current-schema-and-reader). |
| Moving a copy key into a versioned metric can break a documented maintenance command. | Before handing off registry ownership | Run the lookup examples against source lines and verify prior metric label and description pointers resolve to their present owners. |
| A search for an earlier name, identifier or objective can display a current name alongside a citation for a different source field. | Before accepting point-of-use citations | Follow each marker in the search row, compare it with the displayed field, and exercise both the current and historical source locators. |
| The development database contains the retained sample of an unavailable publisher edition and was initialized under a scratch directory subject to expiry. | Before leaving the review environment idle | Stop the dedicated local services, relocate the existing private cluster within the same filesystem, then compare the cluster identity, source and review counts, both reader editions and both HTTP paths. |
| A synthetic download can admit a different evidence class when reopened from its own address. | Before relying on a saved or downloaded view | Reopen the download of a documented-only mixed-evidence network, compare every record, and retain only validated context that can be redistributed. |
| The printed graph can misstate its evidence scope or reach after a reader expands a branch. | Before handing off a printable view | Compare a ranked graph, a mixed-evidence profile and an expanded network against the underlying records. Derive caption text from the admitted branches and filter, then test reopening and printing. |
| A source-code license or an old API manual can be mistaken for current data rights or live service access. | Before classifying an outside project | Read official project documentation and label historical access, current licensing and unverified details separately. |
| A filing index is much smaller than the actual returns. A synthetic transfer row may also understate receipt, review and amendment storage. | Before quoting scale cost | Measure local row and index bytes, count publisher archive members using directory metadata only, and price a low and high set of stated assumptions. |
| Requiring sole-owner approval of that same owner’s PR can block all merges. A CODEOWNERS entry can also silently lack write eligibility. | Before documenting account controls | Verify a real repository maintainer and the actual CI job. Configure PR and check requirements separately from future independent approvals. |
| Removing an accidental dump from a later commit can leave it downloadable from repository history. Renaming a file can hide its extension. | Before checking public repository artifacts | Scan staged Git blobs and committed trees, recognize dump and archive signatures, and exercise a file deleted before the PR tip. |
| Fixed examples can miss a boundary that counts an amendment twice or treats an unknown amount as zero. | Before preparing independent review | Generate fictional ledgers, compute expectations outside SQL, compare published rows and sums, and record the human review as open. |
| A copied graph can lose its filters, or an old URL can silently display a different release after withdrawal. | Before publishing shared links | Pin reader edition and comparison day, refuse unavailable editions, and check printed captions and neutral previews. |
| A recently retrieved copy, a challenge, or a future filing period can make stale evidence look current. | Before labeling relationship age | Derive the most recent supporting source date at its stated precision. Disclose the comparison day, warn in words and exercise every relationship surface. |
| A checksum proves file identity but cannot detect a dropped row or changed amount after parsing. A published control total could also reveal a withdrawn record. | Before using the first publisher controls | Compare scoped publisher inputs with persisted results in the import transaction. Publish statuses and keep sensitive control values private. Verify a deliberate mismatch in the actual reader. |
| Sample visibility can be confused with activity across all sectors. Disclosure duties and the fields retained differ by source. | Before presenting source selection or coverage | Pair each source with its record type, periods, exclusions and publisher evidence. Keep the decision on a third source open. |
| A permissively licensed wrapper can embed a renderer or native library under different terms | Before approving the dependency gate | Compare the lockfile, shipped notices and upstream licenses. Deny unknown components and record unresolved distribution decisions. |
| A person withheld at the profile can still be reconstructed from shared citations, person-linked edges, URL parameters or exports | Before any demonstration of a person profile | Bind institutional capacity to a current reviewed primary source. Exercise source withdrawal, dependent reads, mixed networks and person-focused downloads. |
| Formatting money as binary floats can change a cited amount, and local time can move a reported day | Before changing presentation | Exercise exact decimal strings, incomplete periods and two locales. Keep publisher quotations and machine-readable values intact. |
| An internal schema change can silently change the public row shape or remove a reader grant | Before changing a published view or routine | Freeze the v1 columns, types, function signatures and read permissions. Exercise both reader roles after forward migrations. |
| Migrating an applied database can rewrite checksums or silently replay DDL | Before changing the migration entry point | Compare maintained SQL runners against the existing transaction and ledger. Test fresh setup, replay, drift and rollback. |
| A citation can carry a different release from its figures, or a withheld source can identify itself through a version | Before attaching the stamp | Fingerprint only the reader’s admitted release and test replay, role isolation, publication changes and consistency between HTML and JSON. |
| A new ordering or formula can change what looks important without changing its citation | Before changing ranking or accounting | Register the version, eligible rows, formula and limitations. Link every user-facing ordered collection and computed figure to its definition and check the implementing queries. |
| A local review login could be reused for a hosted service | Before restoring any prepared source | Separate the local database grant and reject the local credential without an explicit loopback startup context. |
| An objectives extractor could display a code definition from another publisher, publish a paraphrase or turn an empty field into a statement of nondisclosure | Before exposing an objective field | Read the source version’s exact permitted fields, require the publisher’s complete code definition and verify both missing and explicit nondisclosure. |
| A dated event beside payments can imply causal success, and a third party’s statement can be mistaken for an official finding | Before showing events or beneficiaries | Restrict events to the issuing authority, disclose timing on every mixed profile, and carry the original publisher’s source type on each beneficiary statement. |
| A model SDK or configurable HTTP client can enter through a new dependency, and an official file URL can redirect to another host | Before the next release check | Inspect locked and declared packages, restrict product network calls, verify all publisher redirects and run negative fixtures. |
| Replaying an older committee cycle can replace a newer name, or a withheld revision can reveal an obsolete name | Before changing the entity projection | Rank revisions by source period, preserve every cited name and test replay and withdrawal against all readers. |
| An old place name can describe more than one jurisdiction or boundary, and a filing location can be mistaken for activity | Before converting the existing associations | Retain the reported role, bind each association to its reference version and consult the existing publisher’s country-code documentation for the sole real filing jurisdiction. |
| A filing year or tax-period ending month can be mistaken for a transaction day or a full fiscal year | Before revising date queries | Preserve precision and distinguish filing dates, transaction dates and reporting boundaries. Test overlap on both sides of a period. |
| A replay could grant publication after a later review withheld a claim | Before replacing review flags | Record the initial rule only on insertion, order subsequent decisions for the same target, and verify that a replay preserves a hold. |
| Withdrawing a challenge or a raw filing field could expose the same claim through a total, an identifier search or an amended version | Before enabling suppression | Apply scope to the immutable record family, hide dependent records when their evidence is withheld and test the actual download and search routes. |
| Merging on an identifier in the wrong register can combine unrelated organizations, and a cached permanent redirect can survive a later split | Before enabling a merge | Require two cited field observations in the same namespace, keep original endpoints, and verify a temporary redirect, split and corrected accounting. |
| A copied field may contain template markers, and a template can accidentally rephrase the publisher’s objective or an attributed beneficiary statement | Before changing claim wording | Substitute structured values once, preserve quotations verbatim and verify that search, evidence and download use the same rendered sentence. |
| A bulk write can retain an incomplete release, and generated volume can exhaust disk or hide reader costs behind a privileged connection | Before the first large synthetic load | Keep each connector release transactional, generate a disposable database and time the production HTTP routes with the normal reader limits. |
| A changing graph boundary can change a financial total without any new records | Before publishing the first computed network total | Carry the exact node IDs and filters through the calculation citation. |
| Historical examples or test IDs in a public repository can identify real records | Before the next checkpoint push | Remove retained real example identifiers from tests and use discovered values only in private local verification. |
| A bounded sample may not have a comparable publisher filing total | At each reconciliation | Store “not comparable” with coverage and units instead of substituting a sample sum for a complete filing. |

### Audit and resumable sequence

| Item | Status | Existing component or conflict | Required revision and acceptance |
| --- | --- | --- | --- |
| 5.1 Structured source terms | Done | 001–013 migrations, both importer modules, transfer SQL, manifests, fixture, reader views and export | Backfill rights records. Permit a bounded local government sample under prepared terms. Require founder review before expansion or distribution. Check drift, attribution and export restrictions. |
| 5.2 Sourced attributes | Verified | core.entity, core.alias, importers, fixtures, search and profiles | Backfill name/type evidence and revision history. Read current claims and display earlier names. |
| 5.3 Reference geography | Verified | core.geography, filter queries, URL fields and fixtures | Replace text associations with time-aware geographic IDs and preserve legacy links. |
| 5.4 Source date precision | Verified | source, assertion, transfer, geography and application dates | Migrate date and period evidence. Test overlap filters and faithful presentation. |
| 5.5 Review records | Verified | core.assertion.reviewed, both connectors and publication views | Record reviewer, rule version, decision, rationale and time. Derive publication from the decision history. |
| 5.6 Reversible suppression | Verified | entity, attribute, source, relationship, totals, graph and exports | Integrate append-only suppression and release into publication views and routes. |
| 5.7 Entity resolution decisions | Verified | core.external_id, duplicate handling, profiles and profile links | Add evidenced exact-identifier decisions, reversible redirects and name-only negative cases. |
| 5.8 Governed claim templates | Verified | free text in both importers and fixture, search, export and evidence | Use structured fields and shared registry templates for every rendered statement. |
| 5.9 Bulk loading and volume budgets | Measured on the original reader and the F2 prototype | import_records.py, fec_transfers.py, fec_transfer_import.sql, profile/search/graph | Both connectors use transactional COPY with replay and rollback tests. [All four measurements and tuning trials](operations/volume-test.md) are recorded. Larger changes await review before scale. |
| 5.10 Maintained database tooling | Verified on native PostgreSQL | scripts/db.py migration ledger and ingestion plumbing | [Database tooling decision](decisions/2026-12-04-database-tooling.md). Use Psycopg for parameters and COPY. Keep the atomic migration ledger and its file checksums. |
| 5.11 Published data stamp | Verified locally | reader dataset, citations, footer, coverage and export | Footer, coverage and citations use one reader snapshot. The export returns its final rechecked release. Replay, changed inputs, reader isolation and a concurrent withdrawal are exercised. |
| 5.12 Metric registry | Verified locally | queries, copy.calculationDescriptions, homepage, profiles and methodology | The registry owns computations and presentation ordering. Method links retain the ledger scope and edition. Static and database checks enforce ownership and immutable versions. |
| 5.13 Versioned data contract | Verified locally | api SQL views/functions, lib/queries and read-only endpoints | Declare and document v1. Gate application SQL on the versioned surface. |
| 5.14 Central formatting | Verified locally | date and currency formatting in routes, components and copy | Centralize locale and precision handling. Enforce through UI checks. |
| 5.15 Publication rules for people | Verified locally | core.entity, fixture director, search/graph/export | Require sourced public capacity. Exclude people from bulk exports. |
| 5.16 Dependency licenses and alerts | Local checks passed. The [hosted advisory scan](operations/dependency-review.md#advisory-delivery) passed on manual dispatch. Scheduled execution and alert delivery are unverified. | npm lock, Python pins, embedded binaries, server-rendered graph and workflows | [License review](operations/dependency-review.md) rejects unrecognized or inadmissible obligations. Weekly updates and a daily advisory workflow are configured. |

Finish each item and its regressions, update this table and commit before starting the next. Audit scope includes all migrations 001–013, the two connector paths and manifests, synthetic SQL, database/HTTP/browser tests, all routes and registries, operational scripts, dependency lock and project documentation. Past migrations stay immutable.

### Retained local database

The native cluster was relocated by same-filesystem rename after a clean stop. Its data and Unix socket are owner-only under the Git-ignored `.local/native-review/`. It accepts no TCP connections. The cluster system identifier, source, entity, assertion, transfer, review and assessment counts, and both reader editions matched before and after. The official and synthetic HTTP paths passed again. The corrected synthetic download reopened with the same two documented relationships. Temporary full archives and comparison extracts from the verification were discarded. This local retention check supplies no evidence of off-device recovery. Launch backup and restore gates remain open.

### Existing-project review verification

The existing-project review is kept privately.

### Storage and cost verification

At application commit `342ff8c`, the complete native gate passed 19 UI tests, 53 Python/database tests, 76 headless cases and six HTTP workflows. Both persistent review links passed after restarting the application. The separate million-transfer run returned HTTP 500 on all 16 requests and removed its disposable database. The retained cluster and both reader editions matched their pre-run receipt.

The cost estimate is kept privately. [Public synthetic volume measurements](operations/volume-test.md#current-schema-and-reader).

### Continuity verification

The public repository reports `main` as its default branch. Its PR #1 merge record identifies the designated code owner. GitHub’s `GET /repos/endsandmeans/platform/codeowners/errors?ref=feat%2Fsession-1-data-foundation` returned an empty errors array after the ownership file was pushed at `f48171c`. The hosted active-rules endpoint returned empty rules and required checks. The integration could not read the collaborator ACL or classic status-check protection (HTTP 403). The local installation lacked GPG for independent signature verification. The public merge record and GitHub’s validation establish the repository evidence. Private account settings and future review notification delivery remain unverified. No account setting or invitation was changed.

### Repository artifact verification

`make test-repository-artifacts` inspected 287 distinct staged Git blobs. `.local/python/bin/python -m scripts.check_repository_artifacts --history` inspected the 1,056 distinct blobs reachable before this checkpoint. Two regression tests passed. One staged a fictional dump disguised as Markdown, replaced its working copy, committed the staged bytes, and removed the file in a later commit. The staged scan and historical scan both found it. The clean tip alone did not. Negative cases also exercised a renamed archive, publisher row/header, XML return, external data path, PDF, malformed lock and the 64 KiB limit. The detector reports Git object IDs and reasons. Visual and narrative content still require review.

### Independent review preparation verification

The review packet gives a new reviewer a synthetic financial ledger, two boundary calculations, a schema diagram, the wording registry, test locations and a disposition procedure. The launch gate still requires an independent human conclusion. The disclosure draft is private at `.local/review/development-disclosure.md` in the active checkout. It is ignored by Git and absent from the application and public repository.

`make DB=native test-data` passed 51 tests, including two property tests that exercise the actual reader against a separate Decimal calculation. They generate up to 64 amended ledgers and 32 split-payment cases in addition to fixed counterexamples. Duplicate boundary members, signed and missing amounts, withdrawals by review, challenges, duplicate values, currencies and the exact cited IDs are checked. The worked USD 142.50 example is one of the executable examples. The complete UI paths for these accounting views passed at the immediately preceding checkpoint.

`make test-licenses test-computation` passed for 343 npm entries, seven Python pins and the registered computation paths. The release-specific PyPI advisory check returned zero active reports. `pip check` found no broken requirements. Review identified a native extension in the latest Hypothesis distribution and an older spelling of Apache-2.0 in sortedcontainers. The test suite uses a reviewed universal Hypothesis wheel and verifies the exact sortedcontainers notice. [Dependency decision](operations/dependency-review.md#accounting-test-dependencies).

### Shared-view verification

An unrestricted synthetic download around a mixed-evidence anchor contains three eligible relationships. Its ranked, documented-only download contains two. At the earlier checkpoint the download’s own address dropped the basis and ranking, so reopening it returned the third, reported relationship. Download URLs now retain the registered ranking and evidence scope. Filter admission, traversal and the initial edition share one snapshot. Final eligibility and the edition are checked again immediately before serialization, including on bare requests. `make DB=native test` passed the 514-pointer and 39-metric gates, 18 UI tests, 53 Python/database tests, 76 headless checks and six HTTP flows. The concurrent withdrawal changed the final release and the query withheld the earlier selection.

The handoff audit found that the unrestricted graph caption claimed all records were documented, and that a branch added a second-degree relationship while the caption still said “1 degree.” The shared graph now describes its evidence population, names the discovery metric where applicable and identifies the expanded branches in print. The governed copy and the admitted branch list are used across the homepage, profiles and explorer. Both viewport tests inspect the mixed-evidence profile and reopen an expanded network. `make test-ui` passed 514 pointers and 18 tests. `make DB=native test-http` passed the build, 74 headless cases and six HTTP flows.

Copy the address or use **Share this view**, then reopen a filtered network, selected relationship or metric ledger. The address records the view’s period, scope, depth, filters, edition and age comparison day. Stamped source links retain exact locator fragments. Data withdrawal displays an edition-unavailable page and the file endpoint returns HTTP 409. Following the available-edition link uses the revised published population. [Method and limits](methodology.md#sharing-a-view).

The initial share URL could encode a default ranking in two positions depending on the entry URL. It now resolves defaults before serialization. Earlier UI assertions required unversioned evidence URLs and the original short title. They now check exact record identity and the required evidence language. `make DB=native test-http` passed the build, 74 headless checks and all six HTTP flows, including print media, both social metadata families, withdrawal and a historical comparison day. The retained official sample passed `.local/python/bin/python -m tests.http_flow http://127.0.0.1:4386 --expect-imports --expect-transfers`. The UI gate verified 510 pointers and 39 metrics, 18 UI tests passed, and `make test-computation` passed.

### Relationship documentation verification

Open a relationship in the graph, evidence inspector or ledger. “Last documented” links to the supporting source dates. An interval that straddles the threshold remains uncertain. Withdrawing the newest supporting source changes the displayed date. The local official reader returned 89 relationships, including 29 older records, 30 uncertain at year precision and 30 with unknown dates on 2026-12-04.

The initial HTTP check exceeded the reader’s five-second limit because the documentation view repeatedly expanded the underlying evidence and relationships. Migration 059 evaluates admitted records and their source IDs once per statement. The bounded official reader counted all 89 dates in 122 ms and joined dates to graph edges in 107 ms. These measurements apply to the sample. See the F2 prototype for the million-record measurements and adoption decision.

`make DB=native test-data` passed 49 tests. `make DB=native test-http` passed the production build, 70 headless cases and six HTTP flows. Both local preview modes passed the HTTP research path. The UI gate verified 495 pointers and 39 metric definitions, and 18 UI tests passed.

### Publisher control verification

A retained register row missing from normalized output and a transfer changed from the publisher's USD 100.44 to USD 99.44 each failed the real connector. The error was returned after the transaction committed the failed comparison. The corrected register replay cleared the flag. A synthetic failed control changed the data version, marked the affected organization, network, campaign, ranking and ledger, and identified the affected assertion in the download. A corrected comparison cleared the warning and changed the release again. Other readers could not obtain the fixture's assertion IDs.

`make DB=native test-data` passed 47 tests. `npm run check:ui` passed 474 pointers and all 39 registered metric definitions. `npm run test:ui` passed 18 tests. `npm run build` and `.local/python/bin/python -m scripts.check_http` passed the production build, 70 headless cases and all six HTTP flows. `make test-computation` passed. The official receipts were read through the local-sample role after replaying only the checksum-matching IRS and transfer inputs. The IRS matched 728,719 rows; 29 FEC items matched USD 1,642,842.85. The 28 filing-wide totals cannot be compared to that sample. The FEC committee sample matched 30 retained records, but its original archive-wide count remains unavailable because the live file changed. No new population was imported.

### Source-selection verification

From either reader, open **Methods & coverage** and read **How sources are chosen**. The local official reader also describes the bounded collection. Both modes link to the IRS disclosure exceptions. `npm run check:ui` verified 463 pointers. `make DB=native test-http` passed 70 headless cases and all five HTTP flows, including the new source-selection assertions. The [provisional decision](decisions/2026-12-04-source-selection.md) records the trigger before selecting a third source.

### Dependency gate verification

The license gate checked 343 locked npm entries, five pinned Python packages and the installed bundled-library inventories. The npm audit and the release-specific PyPI check each returned zero advisories. Negative fixtures rejected an indirect package with no license, an incompatible conjunct, an unknown alternative and an unreviewed bundle upgrade. The historical scratch path for the headless executable was absent. With the installed headless runtime, `make DB=native test-http` passed 70 cases and all five HTTP flows. The remaining native gates passed, including 47 Python tests, 18 UI tests and the deterministic-computation checks. An earlier computation scan treated CI dependencies as runtime dependencies. They now have a separate allowlist and the ingestion import gate still rejects them.

Parallel and self-transfer evidence paths are distinct in server-rendered HTML. Keyboard inspection and highlighted paths passed at both viewport sizes. The [graph decision](decisions/2026-12-04-graph-renderer-license.md) identifies the rendering library change and its effect on placement. The scheduled workflow and delivery of GitHub notifications require default-branch configuration. Neither has been observed on the host.

### Person publication verification

Open the fictional director's profile and follow the leadership-role citation to the exact appointment field. A withdrawn role or superseding source removes the profile, its search matches, incident relationships and private appointment source. The fictional institution retains its profile. Person-focused downloads return 404. Mixed-network files retain only connected eligible records, omit person-specific citations and remove person trace targets. Unrecognized filter text cannot be echoed into the download.

The native checks passed 44 database/connector/policy tests, 17 UI/contract tests, 70 headless cases and the built public, synthetic, suppression, resolution and person HTTP flows. The local official reader retained 168 entities, 89 relationships, 504 attributes and 166 sources. Its person count was zero. [Current policy and withdrawal procedure](privacy.md#people-and-institutional-capacity).

### Display formatting verification

The shared display module owns every structured number, currency and period in the research interface. Its default locale preserves year-first dates, original currency codes and the source's decimal scale. The evidence title, inspector, search and ledger receive typed amount tokens from the governed statement template. The canonical statement, export data, source quotations and identifiers keep their original values. A reader can follow a total to its ledger, inspect the claim and compare its displayed amount with the original field.

`make DB=native test` passed 42 database tests, 17 UI/contract tests, 70 production-build headless cases and the HTTP flows. Tests cover two locales, a signed amount beyond JavaScript integer precision, more than 100 decimal places, unknowns, a UTC date boundary, partial dates and direct component formatting. `npm run ui:where -- format.currency` resolved the formatter owner.

### Public data contract verification

The [v1 contract](public-data-contract.md) covers 27 views and 18 functions. Both readers opened every view. A second schema and an appended column preserved compatibility. Changing a column name, changing a function signature and revoking a reader grant each failed the contract check. Application queries name v1 objects and the pool validates the major version before serving records. Prior contract editions are compared with the pull request base or pre-push head in CI.

The initial HTTP run reached the persistent preview a second before migration 054 committed and returned its unavailable state. The HTTP harness now applies the migrations before exercising that database. The native run passed 42 database tests and 14 UI/contract tests. After setup, the production build passed all 70 headless cases and the public, synthetic, withdrawal and redirect HTTP flows.

### Metric registry verification

The [metric and ordering registry](../apps/web/ui/metric-registry.json) defines 39 methods. Both ranking choices derive from their registered owner. Each ordered record list names its method. Amount and count citations retain their contributing rows and link to a versioned definition. The synthetic export identifies its order and path methods. New unregistered aggregations and sorts failed the static gate. PostgreSQL rejected a changed definition under its original version, retained both editions of a test successor and advanced the release identifier. The local gate passed 39 Python and database tests, 13 UI and metric tests and 70 headless cases.

The existing million-transfer database retained qualifying organization order version 1 and installed version 2 for profile evidence batches. The static metric check now compares retained definitions with `origin/main` and rejects changes or removal before database setup.

### Published data version verification

Both loopback readers displayed the governed identifier on the homepage, individual figures and coverage. The synthetic download matched the HTML. An unchanged replay retained the identifier. A review, suppression, new import or active methodology change advanced it. The generic reader did not disclose synthetic changes. A held application read transaction kept its original citation and figure while a second connection withdrew the claim. The next read saw the new stamp and the withdrawal. Immutable source content receipts live outside the source row type, preserving existing whole-row amendment imports. The full local gate passed 38 Python and database tests, 12 UI tests and 68 headless cases.

### Database tooling verification

The local database had 49 applied migration names, checksums and original timestamps. Their combined digest was identical before and after the driver switch. A fresh batch with a failure in its second file rolled back the first table and the ledger. Both connector replays, partial-failure rollback and the million-transfer generator passed through the driver. The normal production build and 66 headless cases passed. All 37 final Python and database tests passed, including loopback-only Compose port selection. Docker is unavailable on this host, so the actual container startup and connection await the hosted gate. [Tool evaluation](decisions/2026-12-04-database-tooling.md)

### Bulk-loading and volume checkpoint

Use a disposable synthetic database with 20,000 organizations, 120,000 supporting source versions, one million current documented relationships and one million matching transfers. Ten transfers cite different line locators in each synthetic filing. Record source, heap and index sizes before cleanup. No official sample is enlarged. Budgets set before measurement on the local production build are 3 seconds for the homepage, 2 seconds for an organization profile, 2 seconds for an organization-name search and 2 seconds for a depth-two graph. Measure full loopback HTTP responses after warmup, report the slowest of three measured requests and retain the ordinary five-second reader statement limit. A timeout, error page or missing records fails the route. Try query and index corrections first, and record any larger proposal with the failing evidence.

Release rows enter a temporary COPY stage, then set-based inserts and review decisions commit together. A failing geography reference rolled back the source and identity writes. A quoted multiline field survived import and replay byte-for-byte. The normal gate passed 35 database and Python tests and 66 headless checks, and the two loopback previews passed their research flows. The [measured results](operations/volume-test.md) and [scale proposal](decisions/2026-12-04-published-record-access.md) record the separate scale failure and the remaining decision.

### Claim template verification

The versioned [claim copy registry](../apps/web/ui/claim-templates.json) owns every rendered relationship and attribute statement and the source-entry templates. The database substitutes each publisher value once. Both connectors and the fixtures now insert structured assertions. The original wording of older extractions is private. All 89 official relationships and 504 official attributes produced governed statements. `npm run ui:where -- claim-template.relationship.funds` located the funding template. The HTTP test searched for the exact sentence from a synthetic download and opened the same evidence record. Missing template types, changed content under an existing version and attempts to insert hand-written claim text were rejected.

An initial implementation expanded the same publication joins several times. Reading structured edges once reduced the local register from 908 ms to 89 ms and the depth-two graph from 2,838 ms to 42 ms. The citation and exact-identifier joins separately exceeded the five-second reader limit. Restricting citations to the selected record and matching original filing evidence before canonicalizing identities reduced those lookups to 61 ms and 130 ms respectively. The required local checks passed with the reader timeout unchanged.

`make DB=native test` passed the computation gate, 12 UI tests, 34 database/connector/policy tests, the production build, 66 isolated browser cases and the HTTP investigation, suppression and resolution checks. Both stable review previews also passed `tests/http_flow.py`, including the dedicated official-sample checks for identifiers, filing precision and itemized transfers.

### Entity resolution verification

Only a pair of independently cited, exact identifiers from the same namespace can create a match candidate. An explicit operator decision merges groups or splits them. Profiles, search, attributes, source entries, network focus and financial endpoints use the surviving organization. The source assertions retain their original endpoints. Withholding match evidence removes the redirect. The bounded local sample has 108 identifier observations and zero candidates. Its 168 entities, 89 relationships and 29 transfers remained visible.

An initial canonical endpoint join exceeded four seconds on the local sample. Testing endpoint membership once and joining just the active redirects reduced the relationship count to 102 ms including the client invocation. The local homepage returned HTTP 200 in 0.91 s. A separate execution plan showed the campaign calculation repeatedly solving membership for each amount. Materializing its boundary once reduced synthetic execution from 25.8 s to 28.8 ms. An early disposable test correctly detected an in-development migration checksum change; the fresh final run used the settled files.

`make DB=native test` passed the computation gate, 12 UI tests, 33 database/connector/policy tests, the build, 66 isolated browser cases and all HTTP flows. The HTTP fixture merged two organizations, followed the earlier profile URL to its survivor, counted the underlying transfer once as a self-transfer, split the match and reopened the original profile and graph. No existing official organizations were merged.

### Suppression verification

A private event can withhold or release a claim family, attribute series, entity or publisher source family. The same reader projections govern search, graph traversal, totals and exports. Withholding a challenge withholds its dependent relationship. The source, evidence and profile routes show a neutral notice only when the decision authorizes one. The validator serializes transitions. No original record is deleted.

The built HTTP test follows an amended transfer, withdraws it through its earlier revision, checks its evidence notice, removes it from search, the explorer and the JSON download, verifies the changed campaign gross, then releases it and checks that all values return. A privately withheld entity returned 404 from both profile and export. The tests use a disposable synthetic database. A separate bounded-format fixture verified that official identifiers, raw names and source links are withheld together and unrelated records survive. On the local sample the unsuppressed relationship count executed in 10.4 ms, and the homepage returned HTTP 200. `make DB=native test` passed the computation gate, 12 UI tests, 31 database/connector/policy tests, the production build, 66 isolated browser cases and all HTTP flows.

### Claim review verification

The assertion and attribute tables no longer contain a review flag. The evidence page shows the accepting rule, version, basis and timestamp. Existing records received a provenance-preserving backfill. The prior flag did not identify an original reviewer or decision time. New imports write named decisions only when inserting a new revision. Withholding a later revision never republishes its predecessor. Source quotations, objective codes, official events, beneficiary statements and campaign declarations also require a decision for their exact entry.

The backfill covered 89 official assertions and 504 official attribute revisions. The synthetic dataset has 14 assertion decisions, 20 attribute decisions and eight typed entry or declaration decisions. No assertion or attribute lacked a review after migration. The local reader retained 89 relationships and 29 transfers. The generic reader saw zero relationships. `make DB=native test` passed the computation gate, 12 UI tests, 28 database/connector/policy tests, the production build, both HTTP flows and 66 isolated browser cases. The HTTP evidence route displayed the accepting review. The regression suite rejects edits to decision history, verifies a hold removes a transfer from totals and confirms that readmission is a new decision.

### Source date precision verification

All 30 bounded IRS filings retain the source submission year and tax-period ending month. None supplies a fiscal year, calendar year or start date. All 29 verified FEC transfers retain their exact booking day. The evidence and source routes, official timelines, geographic version checks and synthetic export carry the reported precision. Inclusive overlap tests cover a quarter-only booking across discovery, the relationship list and arbitrary-boundary totals. Leap-day tests distinguish valid and invalid dates. Unknown dates are visible only in an unbounded period.

`make DB=native test` passed the computation checks, 12 UI tests, 26 database/connector/policy tests, the production build, both HTTP flows and 66 isolated browser cases. The additional `tests/http_flow.py` check on the local government sample followed a filing relationship to its source and compared the displayed year and ending month against the publisher fields. The synthetic investigation and official transfer ledger also passed over HTTP.

### Geographic reference verification

All 89 local filing-jurisdiction associations and three fictional associations now point to verified boundary versions. The generic reader sees zero references. The sole real country mapping uses existing IRS reference documentation under the prepared IRS terms. Filling this gap added no third publisher or investigative dataset. Field names and parent hierarchies make no country assumption. The tests preserve historical names and earlier shared links, reject overlapping boundaries and prevent closing a version in a way that invalidates an existing association. The filtered browser flow now carries a stable place ID into the network and underlying transfer ledger. `make DB=native test` passed the computation gate, 12 UI tests, 24 database/connector/policy tests, the production build, both HTTP paths and 66 browser cases.

### Sourced attribute verification

A historical-name search formerly displayed the current name with a marker for the earlier source field. Search rows now use the current name marker independently of the matching earlier name, identifier or objective. Search results, directory entries and profile headings cite the exact entity type field. On both viewport sizes the historical-name test opens the name, earlier name and type markers and reads the exact field at each destination. `make test-ui` passed 514 pointers and 18 tests. `make DB=native test-http` passed the production build, 76 headless cases and six HTTP paths.

The registration importer previously replaced the stored name, and the graph inferred name provenance from a general source link. Names and types now come from separately classified, append-only field claims. Historical names remain searchable. Both source IDs and reproducible attribute locators accompany exported node identities. The source and profile routes share the attribute component.

All 168 local sample entities and all nine fictional entities resolved both current fields to their matching evidence. The generic reader returned zero. Replaying the fixture kept both name-revision IDs. A reported name retained its class and a withheld successor removed its campaign declaration and incident relationships. A provisional query joined name and type rows repeatedly. Grouping current identity fields once reduced the measured local entity count from 21.3 ms to 3.2 ms and the relationship count from 21.5 ms to 3.8 ms. The reader required an explicit execute grant on the pure citation-ID function. The full `make DB=native test` then passed the computation gate, 12 UI tests, 23 database/connector/policy tests, the production build, both HTTP research paths and 66 browser cases. No real sample was expanded.

### Computation verification

`make test-computation` passed the application and connector gates and their negative examples. `python3 -m unittest tests.test_computation` verified a blocked unregistered redirect without contacting its destination. `make DB=native test` passed the computation gate, 12 UI tests, 22 database/connector/policy tests, the production build, both HTTP flows and 64 browser cases. `python3 -m ingestion.source_terms check` matched all five saved policy inputs. Downloading the pinned registration archive through the official FEC redirect reproduced its manifest checksum. The temporary download was removed. The active workflow invokes this gate through `make test`; the hosted feature-branch run still requires a pull request or workflow-dispatch access.

### Official event and beneficiary verification

`make DB=native test` passed 12 UI tests, 20 database and connector tests, the production build, both HTTP research paths and 64 browser cases. An organization and a source-declared campaign both show the standing timing notice beside their financial information. Readers can open an event or a secondary-source beneficiary statement at its version and locator. Invalid dates, unsupported event types, unofficial publishers, missing statements and generic causal edges fail the publication checks. The original assertion schema lists control and coordination as available predicates. Neither ingestion module assigns either predicate, and the local database had zero such rows. A citation regression check caught a callback receiving an array index in place of a source fragment. Source fragments now belong to the source pointer.

### Objective verification

`make DB=native test` passed 12 UI tests, 17 database and connector tests, the production build, both HTTP research paths and 62 browser cases. Tests reject unsourced objective nodes and generic assertions, missing definitions, withdrawn field permissions and cross-reader publication. A superseding source closes earlier values on profiles while the cited historic version retains its own text. Browser checks follow a literal search through the profile to the exact source entry and distinguish absent evidence from a published nondisclosure. Objective text is kept separate from evidence of an entity's name. No real objective source was imported.

### Computed network verification

`make DB=native test` passed all 12 UI tests, 14 database and connector tests, the production build, both HTTP research paths and 60 browser cases across two viewport sizes. A reader can change the ordering and depth, filter by date and place, open a network and follow a subtotal to the contributing claims. The local sample exercised discovery with zero campaigns. The first browser run caught a citation link inside the anchor link on the homepage. The shared record list now renders them as independently operable links. The database tests compare campaign and explicit boundaries, repeated members, distinct ranking bases and an undeclared campaign.

### Prepared government samples

The dedicated local database login sees 168 entities, 89 relationships and 166 source versions. The generic deployment reader sees zero in all three projections. The demonstration reader remains isolated. Thirteen database tests passed, including the 30-candidate boundary, larger and non-local scope refusals, drift and generic-reader isolation. The ownership gate, 12 UI tests and production build passed. The first local HTTP check hit the five-second database timeout because permission joins expanded repeatedly for each endpoint. Reusing the permitted endpoint and source sets within each statement reduced the local relationship-count execution from 205 ms to 1.03 ms and the identity-source count from 168 ms to 0.95 ms. Both HTTP flows and all 56 browser checks passed. The retained sample passed `tests/http_flow.py --expect-imports --expect-transfers` with identifiers derived from source records. No human review level was granted.

### Verified addendum checkpoints

**5.1, original Addendum 1 checkpoint (superseded for bounded local access).** [Source review packet and founder command](data-sources.md). Five live policy documents matched their saved copies. All three real connector commands stopped before download. The owner counted 166 retained real source versions. The public reader counted zero sources, entities, claims and coverage rows. The synthetic reader retained its three published source versions. Previously valid real entity, claim and source URLs returned HTTP 404. The real-data API is closed. The pre-existing private demonstration source remains excluded from the demonstration export. Current real holds require qualified legal review. The final `make DB=native test` passed 12 UI/governance/network tests, 13 database/connector tests, the production build, both HTTP flows and all 56 browser checks. `python3 tests/http_flow.py http://127.0.0.1:4382 --expect-withheld` passed against the retained local records.

### Governance and decisions

The current ownership lookup found a stale documented financial-label pointer after metrics moved, and its text search missed the line of the generic snapshot query. Lookup now uses TypeScript declarations for functions, runtime literals for named controls and the active versioned definition for metric fields. Prior financial and coverage labels and calculation-description keys resolve to their current fields. The gate runs the published examples and checks that every lookup has a source line. `make test-ui` passed 514 checked registry pointers, 39 metrics and 19 tests; `npm run --silent ui:where` listed 956 named locations including nested metric fields, formatting and settings.

The branch already contains all nine original UI governance tasks, including the registered profile template, stock lint rules, maintained primitives, query/copy/citation registries, graph decision and two-viewport accessibility gate. The new work extends those owners with sourced attributes, data stamps, metrics, claim statements, versioned queries and formatting. The [founder register](founder-actions.md) owns the deferred contributor, people, name and source decisions. Prepare options at their decide-by triggers. The central display name and tagline are in `apps/web/ui/copy.ts`. The application consumes them through `apps/web/ui/brand.ts`, which also owns the download filename. The [roadmap](../ROADMAP.md) records all deferred triggers and the launch gate. The local real API/export path stays closed under Addendum 2. No public deployment or new source import is in scope until its gate is met.

[Specification §41](spec.md#41-first-implementation-session) now defines one sequence through the interface and ingestion. The deliverable is a locally runnable, evidence-backed research path. Review and merge are separate decisions.

| Checkpoint | Acceptance evidence | Status |
| --- | --- | --- |
| Baseline (§41.1–3) | Inspect upstream, preserve license, compare revised specification byte for byte. | Verified at main 88135a1 (SHA-1, AGPL-3.0). |
| Foundations (§41.4–11) | Install from documented pins, replay SQL on a fresh database, exercise the reader roles, record methodology and fixtures. | Native PostgreSQL 16.16 runs over a private socket; migrations applied and demonstration records loaded. Native 16.16 migration/replay, role isolation, fixture, evidence and accounting tests passed. |
| Discovery (§41.12–15) | Arrive without a query, see ranked database results and their metric, search across record types and change geography, role, category or dates. | Local HTTP checks passed for discovery, multi-type search, category, date and geographic role. |
| Investigation (§41.16–19) | Open a campaign and entity, expand a network, inspect a claim and follow its citation to a versioned source. Show synthetic status at every step. | Synthetic campaign and multi-hop graph checks passed. Public organization, claim and source checks passed. |
| Ingestion (§41.20–21) | Establish FEC and IRS manifests, test idempotence, attempt a bounded, neutrally selected organization-level sample under the source terms. Record provenance and coverage. | Both pinned official archives imported. FEC selected 30 of 20,937 registration rows; IRS selected 30 of 363,100 eligible Form 990 index rows. Duplicate import and source-version checks passed. |
| Verification and review (§41.22–23) | Exercise the user path over local HTTP and PostgreSQL, run applicable §33 regression checks, document gaps, submit a feature-branch PR. | Integrated native build, both reader HTTP paths and secret scan passed. [PR #1](https://github.com/endsandmeans/platform/pull/1) merged through the network-export checkpoint on December 4. [Hosted Compose CI](https://github.com/endsandmeans/platform/actions/runs/47251258376) passed, including the production build and both HTTP research paths. |

## Scope beyond the first vertical slice

Use §38 to assess the full MVP. §37 sequences deeper financial tracing, automated discovery, additional source families, contributions and global expansion. Document which pieces actually run in the roadmap. Production hosting, public deployment and ingestion of individual contributor records require separate decisions.

## Verification record

| Command | Local result |
| --- | --- |
| `make DB=native setup` | Installed the lockfile and applied PostgreSQL 16.16 migrations. Repeat setup preserved the data. |
| `make DB=native import-fec` and `make DB=native import-irs` (same Python module entry points) | 60 source records, 60 current organization-to-record claims. Each archive matched the manifest checksum. |
| `make DB=native test` | Ten database and connector integration tests passed in a disposable database. Production Next.js build and HTTP checks passed with both reader logins. |
| `python3 tests/http_flow.py http://127.0.0.1:4381 --demo` | Campaign, multi-hop graph, evidence locator, source version, search, filters and canonical profile redirect passed. |
| `python3 tests/http_flow.py http://127.0.0.1:4382 --expect-imports` | Real homepage-to-evidence-to-source navigation and exclusion of synthetic records passed. |
| `npm audit --audit-level=high` | Zero reported vulnerabilities. |

The §33 data checks cover shared donors (1), external versus gross flows (2), similar names (3), null amounts (4), geographic roles (5), filing history (6), synthetic isolation (7), mandatory citations (8), separate cluster identity (9), restricted projections (10), cycles (11), filters (12), operation without AI (13), reader permissions (14), and duplicate imports (15). At the first checkpoint, export and automated discovery were tested only at the data boundary. The network-export checkpoint below adds the first public export endpoint.

At the first delivery, verification used HTTP and database checks. The governance checkpoint below adds isolated headless browser coverage. Responsive styles, semantic HTML, native forms and accessible graph tables are implemented; visual layout, pointer zoom and screen-reader behavior await interactive review. The pull-request workflow exercised Docker Compose on Ubuntu. Local verification used native PostgreSQL.

## UI governance checkpoint

The civic ledger review and the entity introduction and graph label review are kept privately. All 152 production browser cases passed. The four-width review covered 120 route and theme combinations with zero axe violations.

1. Inventory the routes, duplicate controls and rendering dependencies. Preserve GET form fields, stable URLs, evidence links, responsive layouts, both color modes and no-JavaScript reading.
2. Wire the application to named page templates, reusable research patterns, maintained control and graph libraries, and one theme. Give rendered controls stable inspection pointers and document their owners.
3. Gate changes in CI. Verify architecture boundaries, rendered controls, graph links, both reader modes and existing database checks before review.

All three UI checkpoints passed locally on the open feature branch. Every research route uses the shared page template. The [ownership index](ui-governance.md) covers 19 named UI components and regions and 36 interaction pointers. `make DB=native test` passed the ownership check, three DOM interaction tests, ten database/connector tests, the production build and both HTTP flows. The real imported sample also passed `tests/http_flow.py --expect-imports` on the refreshed public preview. A temporary route-local button with a local class and unregistered action was rejected by the gate. Desktop visual and assistive-technology review remain open.

## Governed queries, copy and citations

On the existing feature branch, first isolate query functions and retire the profile exception. Then move visible copy and component behavior behind registered owners and expose source and calculation citations. Last, verify the registries, desktop/mobile accessibility, keyboard paths and both reader datasets on the built application. Keep release and merge separate.

| Checkpoint | Acceptance | State |
| --- | --- | --- |
| Owners | Resolve profile, route, text, query, slot, action and citation owners. Enforce the boundaries in CI. | Implemented. |
| Provenance | Open a value’s document or a total’s contributing records and versioned method. Preserve distinct assertion locators when sharing a citation. | Implemented. The shared SQL transfer basis preserves the previous accounting boundary. |
| Verification | Exercise both readers, all route families, mobile/desktop axe, keyboard and citation navigation. Publish the checkpoint on PR #1. | Passed locally on the production build. The PR workflow runs the same checks in Compose. |

The graph decision records how to add branch expansion, evidence panels and highlighted paths within the existing pattern. The subsequent network investigation checkpoints below implement those features under §13.

### Verification for PR #1

| Command | Result |
| --- | --- |
| `source .scratch/session-1/native.sh` then `PLAYWRIGHT_BROWSERS_PATH="$PWD/.scratch/governance-tightening/browsers" make DB=native test` | Registry gate passed, nine UI and governance tests passed, ten database/connector tests passed, Next production build passed. Both reader HTTP flows passed. All 42 Playwright tests passed, including 12 public-reader checks, 28 demonstration checks and two isolated unavailable-database checks. |
| `npx --no-install tsc -p apps/web --noEmit --noUnusedLocals` | No diagnostics. |
| `npm audit --audit-level=high --cache .scratch/governance-tightening/npm` | Zero reported vulnerabilities. |
| `python3 tests/http_flow.py http://127.0.0.1:4381 --demo` and `python3 tests/http_flow.py http://127.0.0.1:4382 --expect-imports` | Both refreshed localhost previews passed, including imported records and source navigation. |
| `npm run ui:where -- NAME` | Resolved RecordProfile, filter-geographic-role, slot.filterFieldColumn, financialMetricLabels.gross_known, getCampaignFinancialTotals and sourceCitation to source lines. |
| `npm run test:ui` | Includes negative cases for route DOM, styling, copy, SQL, imports and stale/undefined slots. An additional temporary unregistered component was rejected. |

The imported-record audit caught an accessible-name mismatch on truncated graph nodes. The graph now includes the visible short label in its full accessible name, with a regression test. The pagination and keyboard tests wait for the destination and enter the shared table citation through its caption. A stale-slot probe caught the slot factory counting its own declaration as usage. The fixture test now requires a consuming component.

Human review remains for screen-reader announcements, dense graph legibility, physical touch/pinch comfort and interpretation of original documents. The [ownership index](ui-governance.md) and [graph decision](decisions/2026-12-03-bounded-graph-rendering.md) identify the implementation owner and outstanding graph work.

## Network investigation

The bounded graph decision defines the next investigation checkpoints on PR #1. In the explorer, a reader should be able to select an entity or relationship, inspect its evidence, and share or close the selection while retaining the network filters. Profile and evidence pages remain available through ordinary links.

1. Deliver in-place node and assertion inspection with a keyboard-equivalent selector. Admit only selections present in the current reader's bounded result. Verify share, close, back, source navigation and reader isolation.
2. Extend the same network view with branch-specific expansion and bounded traversal. Validate shared descendants, deterministic limits and filter changes before recording availability in the roadmap.
3. Add bounded directed path inspection with ordered, cited steps. Verify that unsupported direction, missing amounts and truncated views retain their uncertainty.

The inspector checkpoint passed `make DB=native test` on the production build: nine UI/governance tests, ten database tests and 44 browser checks. The inspector accepts only records in the filtered network. Desktop and mobile tests opened an SVG edge by keyboard, reopened the shared selection, followed the entity selector, closed it with focus restored and revisited it through browser history.

Branch expansion now loads adjacent records in deterministic eight-record pages. The URL stores each expanded parent path. Removing a path rebuilds the view from the baseline and remaining branches. Direct requests are limited to visible parents, four branches, three pages per branch, three degrees and fifty displayed relationships. The production-build suite passed 11 UI/governance/branch tests, ten database tests and 46 browser checks. The branch regression tests cover overlapping paths, cycles, invalid requests, page sizes, global limits and a reload/collapse against PostgreSQL.

The path checkpoint passed `make DB=native test`: 12 UI/governance/network tests, ten database tests and 48 browser checks on the production build. From the focus entity, a reader can trace outgoing or incoming records, limit the path to current documented and unchallenged transfers, inspect each cited step, reload the URL or clear the highlight. The search is restricted to the current filtered table and three steps. An empty result discloses this coverage limit.

## Network export

Deliver the §13/§32 export for one bounded network view. Reuse the explorer’s actual filters, reader, branch budgets and path ordering. Export a versioned JSON representation with source references, locators, methodology, uncertainty and per-source reuse conditions. Exercise the HTTP download in both reader modes, compare its relationships to the visible table, and verify excluded records and original source bodies stay absent.

The v1 JSON download passed the native production-build suite with 12 UI/governance/network tests, ten database tests and 52 browser checks. The export test downloads the file, reconciles assertion IDs with the table, follows source IDs, preserves an undisclosed amount as null, and checks that private sources and unpublished assertions stay excluded. The public reader rejects a demonstration focus. Local public tests exercised the actual FEC/IRS records.

## Organization-level FEC transfers

The 2017–2018 cycle is the latest completed cycle whose committee-to-committee archive fits the existing 120 MB per-download budget. Use only one direction and transaction type for the first sample: outgoing affiliated-committee transfers (24G). Require two cycle-matched registered committee IDs, a source locator and a current electronic filing verified against the FEC filings index. Exclude memo entries, negative or ambiguous items and individual contributor records. Pin the bulk archive, committee register and minimized filing-status snapshot before publication.

Checkpoints are neutral sample reconciliation, transactional/idempotent ingestion in a disposable database, and a real public-reader investigation from transfer amount to source. Record the denominator and the number surviving filing checks. Verify the public download and demonstration boundary again after the real import.

`make DB=native import-fec-transfers` admitted 29 transfers from 30 sampled rows and 9,367 eligible rows. All sampled filings were current in the pinned filing index. One candidate lacked a unique matching Schedule B item and was excluded. Thirteen accepted amounts had fractional dollars absent from the bulk file. All 29 published payer/payee pairs, filing numbers, transaction IDs and decimal amounts matched the minimized item snapshot.

`make DB=native test` passed 12 UI/governance/network tests, 11 database/connector tests, the production build, both HTTP reader flows and 52 browser checks. A disposable database verified idempotence, retirement, replay and restoration through a new reviewed release. `python3 tests/http_flow.py http://127.0.0.1:4382 --expect-imports --expect-transfers` followed a real transaction to its itemized evidence. The local public reader now exposes 89 relationships and 166 source versions. Two sampled FEC filing-image URLs returned HTTP 403 from this environment. The source page and export retain the filing locator and include the FEC itemized-record URL. A direct API request returned the matching item and amount.

## Search and identity

Section 10 calls for a single search entry point. The register already stores official identifiers, but search and profiles do not expose their source. Search also stops after sixty rows.

1. Publish source-backed FEC committee IDs and IRS EINs on organization profiles. Match the identifier, publisher and field in a source the active reader may open. Keep similarly named organizations distinct.
2. Match exact official identifiers, transaction and filing identifiers alongside existing name, alias, statement and source text searches. Keep result navigation and citations tied to the matching record. Add deterministic continuation links and preserve the active filters.
3. Exercise search through both published and demonstration readers. Verify source navigation, normalized EIN input, distinct results across pages, filtered matches and isolation of restricted data.

The published reader exposes 78 FEC committee IDs and 30 IRS EINs with source pointers. A full search traversed all 423 current entities, relationships and source versions in eight pages without duplication. The real public HTTP flow opened an organization by a lowercase committee ID and a hyphenated EIN, followed the supporting source, and found a filtered transfer by its filing transaction ID. The native suite passed 12 UI/governance/network tests, 11 database/connector tests and 54 browser checks. Exact synthetic transaction lookup and unmatched filters passed at both viewport sizes.

## Organization transfer ledgers

1. Define a direct transfer boundary for one organization. Separate incoming, outgoing and self-transfers in original currency. Keep null values, signed adjustments, amendments and challenged assertions consistent with the existing public transfer projection.
2. Add the totals to the governed profile. Each total opens the exact supporting ledger and each row opens an evidence page showing the filing's transaction identifier, booking date, category, amount and source.
3. Reconcile incoming and outgoing aggregates against the imported public records. Verify currencies, unknown amounts, withheld records and the existing campaign boundary on the demonstration reader.

All 29 real transfers reconciled to USD 1,642,842.85 on the incoming side and independently to the same amount on the outgoing side. Each side counts the same inter-organization transactions. The public HTTP check followed a payer's total through the ledger to the filing transaction ID and original source. The native run passed 12 UI/governance/network tests, 12 database/connector tests and the production build. Two browser checks initially selected every metadata panel after the evidence page gained a transfer panel. Changing the assertion to select the evidence-class field resolved the ambiguity. The complete HTTP and browser suite then passed all 56 checks at both viewport sizes, including negative adjustments, unknown amounts and source navigation across the combined database and application checks.
