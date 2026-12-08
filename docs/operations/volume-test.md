# Local volume test

Run `make test-volume` after the regular setup. For a native cluster, use the same libpq settings as setup and run `make DB=native test-volume`. The command builds the normal application, creates a fresh database, and starts a loopback demonstration reader. It returns a failing exit code when any route misses its budget. The ordinary small-fixture gate is `make test`.

The fixture generates 20,000 fictional organizations, a separate identity source for each, 100,000 ten-line filings and one million reviewed financial relationships. Each relationship cites a different source line with both endpoints, date, amount and currency. Each organization has 50 outgoing transfers. The load preserves all database triggers and foreign keys. It represents an organization-only network with uniform degree and no amendment history. A deployment with concentrated hubs, more versions or remote storage needs separate measurements.

## Reproduce a measurement

The reader runs with a maximum of six database connections, a three-second connection wait and a five-second statement limit. Each normal HTML page gets one warmup followed by three complete requests. Timing includes HTML parsing. Success requires a synthetic page with the expected research controls, record links and a matching name on the profile and search pages. An error page fails even when it returns HTTP 200. The slowest timed request must meet the budget set before loading the fixture.

For query work, build once, then run `.local/python/bin/python -m scripts.volume prepare`, `.local/python/bin/python -m scripts.volume measure` and `.local/python/bin/python -m scripts.volume cleanup` in order. Measurement can be repeated. Results live under `.scratch/volume/`. A receipt identifies the disposable database. A second prepare refuses to overwrite the receipt. Setup, measurement and cleanup use the same cluster configuration. The single-command run cleans up after either a passing or failing benchmark.

## December 4 measurements

### Original schema and query trials

Local PostgreSQL 16.16, 4 MiB work memory, production Next.js build and dedicated demo reader. Source versions totaled 120,000 and all one million assertions had a transfer and an accepted review. Database size at baseline was 1,176,288,279 bytes. Across core tables, table storage including TOAST and ancillary forks used 775,929,856 bytes and indexes used 390,299,648 bytes. The original JSON fields measured 179,796,762 bytes within table storage. Sizes vary with PostgreSQL maintenance. The 166 bounded government source versions in the ordinary local database contained 35,327 stored original-field bytes. This is an extraction size, not a measurement of full publisher documents.

The source count returned in 80 ms, one published name in 199 ms and the million-row latest-review count in 163 ms. Counting published relationships and filtering the graph to one endpoint both reached the statement timeout. The relationship count's plan estimated one eligible row and nested a scan of eligible source identifiers inside its joins. The graph materializes the filtered edge set before applying its per-node fanout limit. Search includes rendered relationship statements in its population. These costs affect even an exact organization-name search.

| Production route | Budget | Baseline | Endpoint joins | Endpoint joins and covering review index |
| --- | ---: | ---: | ---: | ---: |
| Homepage | 3 s | 5.008 s | 5.012 s | 5.011 s |
| Organization profile | 2 s | 5.498 s | 6.668 s | 6.872 s |
| Exact organization-name search | 2 s | 5.010 s | 5.359 s | 5.010 s |
| Depth-two network | 2 s | 5.011 s | 5.010 s | 5.011 s |

Every listed time is the slowest of three timed requests. Every request, including warmups, returned HTTP 500. The server recorded statement cancellation. In the endpoint-join trial, one homepage request exhausted the three-second pool wait while other reads remained busy. An elapsed HTTP time above five seconds includes request processing and connection acquisition. These are times to failure, so successful response latency at this scale is unknown.

The first trial joined the eligible endpoint names once instead of looking up both names per relationship. The second also used an indexed latest-review lookup covering decision, rule and timestamp. Neither delivered a successful page. The experiments were discarded with the disposable database. Larger imports remain blocked on performance and the separate source review and cost gates. See the [indexed publication projection proposal](../decisions/2026-12-04-published-record-access.md).

### Current schema and reader

At application commit `342ff8c`, the same fixture and budgets ran against migrations through 059, including dated evidence, source-review receipts and editioned reads. PostgreSQL held 20,000 organizations, 120,000 source versions, one million transfers and one million accepted relationship reviews. The fixture contains no amendments. The database occupied 1,213,234,199 bytes. Core tables including TOAST and ancillary forks used 799,358,976 bytes. Indexes used 403,382,272 bytes. Original JSON fields accounted for 179,796,762 bytes within the tables.

| Route | Budget | Slowest of three timed requests | Successful responses including warmup |
| --- | ---: | ---: | ---: |
| Homepage | 3 s | 7.099 s | 0/4 |
| Organization profile | 2 s | 9.169 s | 0/4 |
| Exact organization-name search | 2 s | 6.862 s | 0/4 |
| Depth-two network | 2 s | 7.173 s | 0/4 |

All 16 requests returned HTTP 500. PostgreSQL reported statement cancellations at the configured timeout. The measurements include other request work and cannot attribute the extra elapsed time to individual queries. The command exited 1 and removed its disposable database. Successful latency at this scale remains unknown. Larger real imports still require an approved performance approach and a passing representative run.

## Publication projection prototype

Run `make test-volume-projection` or `make DB=native test-volume-projection`. The target builds the ordinary production app, prepares a fresh synthetic database, installs its indexed reader and runs the same four HTTP cases and limits. It then checks every generated transfer, withdraws the source for the first ten lines, measures the fallback and rebuild, verifies the remaining lines, and removes the database. Normal setup does not install the indexed copies.

The first indexed implementation still expanded dates for every eligible edge before choosing a page. PostgreSQL’s graph plan materialized roughly 981,000 rows per loop to return 50 links. Fetching details by selected edge ID reduced the measured depth-two SQL execution to 18.724 ms in that diagnostic database. That measurement excludes HTTP, financial queries and page rendering. Supporting dates now use the requested comparison day, including for printed or shared historical views.

On the first complete four-route run with those changes, all 16 HTTP requests returned a valid reader page. The slowest times were 5.849 s for home, 1.531 s for the profile, 2.724 s for search and 1.912 s for the graph. The homepage still grouped anchor records at request time and search still traversed wide relationship rows. The next build projected the default rankings and the narrow text and transaction fields used for matching. Filtered rankings retain the governed financial or relationship ledger. Search still performs literal substring matching and resolves financial presentation and citations for the selected page.

The ordinary official reader initially timed out on a no-match search with the new live search input. Its unbounded join took 3.973 s to count 89 rows. Migration 061 evaluates the existing admitted claim and transfer sets once before joining. The same count took 0.157 s and the real HTTP search returned its correct empty result in 0.799 s.

### Final production HTTP results

PostgreSQL 16.16, migrations through 061, 20,000 organizations, 120,000 source versions and one million transfers. Each route used the dedicated demonstration login, normal production build and unchanged five-second statement limit. The first request warmed the route. The budget applies to the slowest of the next three.

| Route | Budget | Warmup | Timed requests | Slowest | Result |
| --- | ---: | ---: | --- | ---: | --- |
| Homepage | 3 s | 1.442 s | 1.312, 1.275, 1.416 s | 1.416 s | Pass |
| Organization profile | 2 s | 0.965 s | 0.824, 0.790, 0.712 s | 0.824 s | Pass |
| Exact organization search | 2 s | 0.741 s | 0.773, 0.905, 0.840 s | 0.905 s | Pass |
| Depth-two graph | 2 s | 1.080 s | 0.781, 0.670, 0.768 s | 0.781 s | Pass |

All 16 requests returned valid pages. A separate HTTP check followed the USD 0.43 transfer to filing 5, line locator `lines[1]`. The independent full-population check regenerated every expected citation, source key, locator, endpoint, currency and amount. It reconciled 1,000,000 rows to USD 404,088,767.30.

The initial projection took 164.49 s to install, populate and prepare for reads. Its tables used 1,973,649,408 bytes and its indexes used 594,460,672 bytes, together **2.39 GiB in addition to the original database**. The complete fixture database occupied 3,781,794,839 bytes. Temporary files and WAL during refresh are outside those figures.

### Withdrawal and availability

Withdrawing the first ten-line filing committed in 0.004 s. A fresh reader confirmed that the source was hidden and the old projection was ineligible in 1.369 s. During invalidation the full live transfer total exceeded the five-second statement limit in 5.010 s. The reader did not return the previous total. On the smaller mixed fixture, the original and indexed paths agreed exactly under withdrawals, amendments, held reviews and identity changes. Those checks include citation locators, original currencies, self-transfers and boundary totals.

The rebuild took 250.83 s. The independent control verified all 999,990 remaining filing lines, citations and endpoint pairs. Their total was USD 404,088,766.65, exactly USD 0.65 below the original. Immediately after the rebuild the projection occupied 3,946,856,448 table bytes and 890,912,768 index bytes (4.51 GiB combined). Those sizes include space occupied by old row versions. Steady-state space reuse after vacuum remains unmeasured. The run exited 0 and removed its disposable database.

Keep the projection opt-in. Before expanding imports, test incremental maintenance under concurrent withdrawals and writes, measure how long a correct total takes throughout the update, and repeat on concentrated hubs and amendment histories. Include writer waits and peak disk use in the adoption decision.

### Explorer subscription routes

The synthetic volume register explicitly assigns filing 5 to a fictional contest. This adds a source locator to one existing register document and preserves 20,000 organizations, 120,000 sources and one million accepted transfers. The watch cases exercise an organization subscription, its contest counterpart, a full-year category filter and a single-day category filter. Each has a two-second budget for three timed HTTP reads after one warm-up. A result must have Atom entries, filing links, edition metadata and a working conditional request.

Use `.local/python/bin/python -m scripts.volume feeds` on a prepared disposable fixture. The four original research-route checks remain independent. Feed compilation, including temporary disk use and failure before a route can be served, is reported separately from HTTP latency.

On December 5 the canonical reader generated edition `em1-def6f64ae8ab5d62c533b0bb` in 252.807 seconds. The private SQLite index occupied 1,206,665,216 bytes. The 20,000 compressed organization pages occupied 540,296,471 bytes and the contest page occupied 6,330 bytes. The highest five-second sample of cluster temporary files during compilation was 1,974,377,096 bytes. The compiler enforced a 6 GiB single-backend limit. This measurement excludes the optional F2 projection.

| Feed | First request | Three subsequent requests | Two-second budget |
| --- | ---: | ---: | --- |
| Organization | 0.019 s | 0.003 s each | Passed |
| Contest | 0.002 s | 0.001 s each | Passed |
| Full-year funding filter | 0.029 s | 0.001 s each | Passed |
| Single-day funding filter | 0.017 s | 0.001 s each | Passed |

Every request returned a populated Atom page and its matched ETag returned 304. For both filtered results, the first filing locator, date, currency, original amount and both organizations' scoped spending and receipts reconciled to the independent ledger. The fixture contains ordinary organizations. Timing for a million-transfer population with committees, peer jurisdictions, contested filings or concentrated vendors remains unmeasured. The migration replay and premeasurement counts both returned 20,000 entities, 120,000 sources, one million assertions, one million transfers and one million accepted assertion reviews.

## Synthetic contest pages

With a prepared disposable volume database, run `.local/python/bin/python -m scripts.volume contests`. The two race filings reuse existing synthetic source records. The fixture retains 20,000 organizations, 120,000 filings and one million accepted transfers. The compiler publishes the first page under the existing synthetic edition. Its database-local snapshot check invalidates the page after a core write.

| Route | Budget | Warmup | Three timed requests |
| --- | --- | --- | --- |
| State and district selector | 2 s | 2.606 s | 0.953, 0.802, 0.768 s |
| Documented contest spending | 3 s | 2.588 s | 2.362, 2.740, 2.549 s |

The original live reader returned the selector in 3.173–3.355 seconds after warmup. The detail route returned HTTP 500 or timed out. The receipts trace and pattern calculations separately reached the five-second statement limit. An initial compiler mismatch sent the reader down the live path. With a matching index, checking the entire cluster snapshot still missed both route budgets during other database writes. The final reader checks whether inputs changed in its own database and rejects snapshots newer than the reading transaction.

A committed no-op core write invalidated the index. The live route returned its current USD 21.25 total, filing VOL-01 and source link in 10.489 seconds. The optional funding trace and pattern calculation reached the reader deadline and displayed an unavailable notice. This path exceeds the published-page budget. The [incremental reader experiment](../implementation-plan.md#f2-incremental-publication-experiment) remains paused and precedes larger real imports.

### Live race context after invalidation

The original receipt trace and full mechanism calculation reached the five-second SQL deadline. The scoped trace returned eight receipt steps in 0.840 seconds. A 0.816-second check proved that the ordinary-organization spender had no outgoing payment with the filed codes required for a possible mechanism. Committee spenders and other possible matches still use the full label calculation and population counts.

| Million-transfer check | Result |
| --- | --- |
| Published state and district selector | 1.130, 1.074 and 1.071 s after a 4.295 s cold request |
| Published contest spending page | 1.063, 1.082 and 0.961 s after a 1.096 s warmup |
| Live contest after a committed no-op write | 8.343 s, eight matching receipt citations |
| Final live check before receipt withdrawal | 4.504 s, eight receipt shares and citations verified |
| Final live check after one cited receipt was withdrawn | 9.191 s, a new edition stamp and eight corrected receipt shares and citations verified |

Both final live requests returned USD 21.25 and VOL-01. The replacement trace excluded the withdrawn assertion and matched independent receipt sums in USD. The surviving citation opened the expected locator. The first withdrawal trial timed out on that filing's fact clocks. The filing reader now constrains its lookup to the cited source and checks for attribute and typed records before expanding those projections. The final live check used the production server with the index invalidated, without timing a concurrent rebuild. Committee-heavy populations and the full label path at a million transfers remain unmeasured.

#### Committee-spender race check

A separate synthetic mixed-method fixture added one filed USD 100.00 expenditure for an organization with qualifying documented committee patterns. The compiled reader was bypassed by starting the live app against the disposable database without an edition. Three cold HTTP requests preserved the two original filing lines and exact USD 121.25 total through withdrawal and release. The baseline page omitted the qualifying context before withdrawal and after release. Its organization-wide receipt and label statements each reached the five-second deadline.

The scoped prototype returned the original three-step receipt trace in 2.432–2.778 seconds. On the same fixture, scoping the eligibility query to candidate coded filings returned the mixed spender decision in 1.302–1.678 seconds. The first live request used both improvements and returned the qualifying pattern labels and original filing locators in 10.620 seconds. The combined label statement timed out during withdrawal and release, and its retry took both HTTP requests past their deadline. The prototype was reverted. The current reader preserves the verified spending totals while the cold qualifying context remains open.

The same-snapshot comparison showed that one evidence read and three method counts could produce the expected released labels and populations. Their database statements took 12.244 seconds before the receipt trace and other race queries. The next checkpoint separates the availability of the total and receipt trace from the label calculation, then retests cold label counts through withdrawal and release.

The independent reader recovered from injected cancellations of the receipt and label queries separately over production HTTP. The retained section used the same edition as the filed amounts and sources. The scoped receipt traversal permits ordinary spenders at race roots. The eligibility check only opens the outgoing funding projection for claims in filings that can supply a publisher code. A database control kept an ordinary spender eligible through release of its coded claim.

| Cold live state | Race page | Evidence and labels |
| --- | ---: | --- |
| Original | 10.173 s | Both spending lines, USD 121.25, original receipt locators and counts `10001`, `1`, `1` |
| Funding assertion withdrawn | 7.448 s | Both spending lines, USD 121.25, original receipt locators and committee count `10001` |
| Released, two repeats | 16.131 and 14.561 s | Both spending lines, USD 121.25 and original receipt locators. Labels unavailable at the five-second statement limit |

The label statement ran once per cold race request. The earlier repeated calculation pushed HTTP requests past their timeout and could discard the trace. The independent reader preserves the trace when the label deadline is reached. A hash-plan trial on the disposable fixture still reached the label deadline in two of three states. Live label timing remains open.

#### Published committee-spender race

The compiler originally calculated the race spender labels with a second full source query after assembling the edition's organization labels. The repeated query was cancelled after 340 seconds. The original build produced no edition. The compiler now reads the reconciled organization labels from the complete index. An edition with incomplete label coverage still queries the source. The race compiler checks the distribution rights for each filing and assertion that supports the totals, receipt steps and labels.

The released mixed million-transfer fixture published in 1125.825 seconds. Its first cold race request took 1.432 seconds. The response showed both spending lines, USD 121.25, three cited receipt steps and the exact populations of 10,001 single-source committees, one multi-step chain organization and one pass-through spending organization. Each receipt assertion linked to its original filing locator. Both contest citations opened their original filing fields and amounts. A separate cold budget run warmed up in 1.200 seconds, then took 0.068, 0.057 and 0.054 seconds against the three-second budget. The compiler emitted Node's experimental SQLite warning. The small production HTTP fixture exercised both coverage paths and matched the compiled and live race text and controls.

#### Isolated live release recheck

With the compiled receipt temporarily set aside on the disposable database, three fresh production processes served the released race in 12.336, 12.019 and 13.411 seconds with no rebuild running. All returned USD 121.25, both spending lines, the three expected counts and the original receipt locators. The combined label statements took 4.558, 4.149 and 4.631 seconds. The earlier two release cancellations remain unexplained.

A diagnostic plan for the extracted label SQL sorted 999,997 candidate receipts and spilled 67,512 KiB to disk with its normal 32 MiB working-memory limit. Direct statements on a warmed database returned all five exact counts at 2.429–2.489 seconds with the normal limit and 2.350–2.717 seconds across 64 and 96 MiB trials. Each trial rolled back its setting. Keep the current limit and reproduce the deadline misses with controlled reader or rebuild load before changing the calculation.

#### Controlled live race label check

Use a separate copy of the mixed million-transfer fixture with the authored USD 100.00 contest line and without a publication receipt. For each of withdrawal and release, open the production race page in a fresh reader process. Repeat twice with the homepage and formation ledger starting after the race label query becomes active. Confirm the overlap through PostgreSQL activity and check the linked filings within the same edition.

| State | Isolated race | Two concurrent-reader races |
| --- | ---: | ---: |
| Withdrawn | 16.744 s | 15.398 and 16.413 s |
| Released | 15.038 s | 13.229 and 12.874 s |

All six race responses preserved USD 121.25, both contest lines and their filing fields, and the receipt trace with the expected surviving locators. The race label statements were cancelled after 5.001–5.024 seconds and the page marked the calculation unavailable. Each competing homepage returned the exact five counts for its edition in 7.749–9.612 seconds. Each competing formation ledger returned its one qualifying organization in 3.487–4.461 seconds.

An earlier first request on the newly copied database reached the HTTP test client deadline at 17.699 seconds. Its receipt statement was cancelled after 5.002 seconds. The reader log did not record a completed label statement for that request. The first request's response and locators remain unverified. A follow-up first request on a separate released copy returned the three exact labels, cited receipts and both spending lines in 11.632 seconds. The label statement took 3.844 seconds. The follow-up allowed a 30-second client timeout for diagnosis and completed within the original allowance with the database deadline still in effect.

On the released database, two direct reader-role trials returned the same counts and citation payloads from the combined statement and separate count and evidence statements. The combined statement took 2.468–2.548 seconds, counts took 2.408–2.456 seconds, and evidence took 1.288–1.337 seconds. Moving the contributor lookup after receipt grouping preserved the results and took 2.515–2.836 seconds for the combined statement. A separate planner trial discouraged explicit sorts. It preserved the results but took 4.032–4.072 seconds for the label statement alone and 4.031–5.444 seconds after the race sequence. The paired controls took 2.538–3.336 and 4.073–4.757 seconds. Both trials rolled back.

Using the production reader login and a fresh read-only snapshot for each trial, the combined statement took 2.557–2.667 seconds when preceded only by a spender lookup and 3.905–4.458 seconds when preceded by the race filing, totals, receipt trace and eligibility statements. Both trials with each sequence under the five-second limit completed, as did one comparison per sequence with a transaction-local 20-second limit. All six produced the same exact counts and cited evidence payload. The longer deadline was diagnostic and rolled back.

Four follow-up released requests alternated between an edition-pinned race URL and the entry URL that redirects to it. The pinned page took 7.876 and 7.930 seconds, with label statements of 2.862 and 2.623 seconds. The entry page took 11.636 and 11.244 seconds, with label statements of 4.156 and 3.885 seconds. Both entry runs observed a separate entity-redirect lookup active while the race label statement ran. Every response matched the three released label counts and the cited filing and receipt fields. This comparison did not isolate which work caused the earlier cancellations.

Buffer profiles isolated the additional work to plan reuse within the reader session. The label statement accessed about 503,000 shared blocks and wrote 17,148 temporary blocks by itself or after the spending totals. After either the receipt trace or the eligibility statement, it accessed about 835,000 shared blocks and wrote 18,309 temporary blocks. The session's planner settings matched before and after each earlier statement. Discarding cached plans before the label statement restored about 502,000 shared block accesses and 17,148 temporary blocks. The label statement took 2.720 and 2.856 seconds with the reset, compared with 4.312 and 4.294 seconds in the paired trials. These counts include repeated block accesses. One read-only profile reported three shared blocks written and zero dirtied. All profiling was on the disposable database. The first HTTP timeout remains unclassified.

#### Stable entity-redirect planning

Nested plans on PostgreSQL 16.16 identified the reused statement inside `api.read_entity_redirects()`. Both earlier calls disable merge joins within their own statements. A redirect plan prepared there was later reused three times by the label calculation. Each execution accessed 137,374 shared blocks, compared with 26,171 when merge joins were available at planning time.

Migration 114 enables merge joins inside the redirect function. The function keeps its caller's permissions and uses the same security-barrier view. In rollback-only tests, the label statement after eligibility took 2.624 seconds after the change, compared with 3.762 seconds before it. The label statement after the receipt trace took 2.435 seconds, compared with 3.755 seconds before it. Nested redirect calls returned to 26,171 shared block accesses each. The complete counts and citation payloads matched across every trial.

Apply the migration to the disposable mixed fixture and leave the publication receipt absent. After withdrawal and release, open both the entry URL and the edition-pinned URL in fresh production reader processes. In each state, repeat both forms while the homepage and formation ledger start during the label query. Follow both spending filings and the visible receipt citations. The table gives the whole race response time, followed by the label statement time in parentheses.

| State | Entry alone | Pinned alone | Entry with readers | Pinned with readers |
| --- | ---: | ---: | ---: | ---: |
| Withdrawn | 7.626 s (2.781 s) | 7.256 s (2.381 s) | 8.192 s (2.944 s) | 7.209 s (2.626 s) |
| Released | 7.143 s (2.277 s) | 8.409 s (2.780 s) | 10.395 s (3.923 s) | 11.060 s (4.470 s) |

All eight responses returned USD 121.25, both original spending lines and locators, and the receipt trace. The withdrawn race showed 10,001 single-source committees without the withdrawn citation. Release restored that citation and the two coded label counts of one. The competing homepage returned all five expected counts in 4.990–8.218 seconds, and the formation ledger returned its one qualifying organization in 2.091–3.676 seconds. All label statements completed within five seconds. The live race page still exceeds the published edition's three-second budget in these trials.

The first request on a fresh copy of the released database opened in 8.597 seconds with the normal client timeout. Its label statement ran in 2.558 seconds. Both spending filings, the released labels, and the original receipt locators matched.

#### Race reads during publication

With migration 114 applied on the disposable fixture, the race label statement overlapped the compiler's filing-attribute scan in both states. The withdrawn page took 8.763 seconds, with 2.797 seconds in the label statement. The released page took 8.533 seconds, with 2.877 seconds in the label statement. Both showed USD 121.25, the two filed spending lines and the cited receipt trace. The page removed the withdrawn citation and restored it on release with the exact three released counts.

The first withdrawn trial returned the expected race result, but the process matcher included the monitoring query. The verified trials excluded monitoring statements and observed the live label query overlapping the compiler cursor. The withdrawn build ended after the overlap check. The released build finished in 722.939 seconds.

The released receipt matched the current database snapshot and compiler revision. The compiled race returned all three labels, the two original spending lines and locators, and the cited receipt steps in 1.169 seconds on its first request. In a separate budget run, the warmup took 1.057 seconds and the three timed requests took 0.060, 0.047 and 0.044 seconds against the three-second budget.

## Synthetic public homepage

With the disposable million-transfer database prepared, run `.local/python/bin/python -m scripts.volume homepage`. The test warms the production homepage, makes three timed requests under its existing three-second budget, checks the payment evidence links and all five pattern links, then withdraws and releases a displayed synthetic assertion. It checks the old shared URL and compares the current ranking with the input transfers before, during and after the replacement build. It opens the cited filings and a zero-count pattern ledger in each phase. The research register retains its own three-second case at `/?view=research`.

The first published run returned the cold page in 3.957 seconds and the three timed pages in 1.822, 1.912 and 1.817 seconds. All four responses contained payment evidence links and all five pattern counts. A withdrawal changed the edition and removed the assertion. The next homepage took 12.893 seconds. Race selection and the research link remained available. Both optional calculations reached the reader deadline, so the page showed an unavailable notice and returned neither stale payment links nor pattern counts.

The compiler originally re-read the full graph and documentation views for each selected payment. A single lookup was still running after 152 seconds. The final compiler reads the selected IDs once, then takes their filed amounts, periods and cited names from the same transfer and identity scans used for publication. The campaign-free paired fixture checks the indexed result against a fresh live response. The volume measurements apply to the synthetic population described above. Larger real imports remain gated on F2.

The combined benchmark and withdrawal command passed on a second publication. The cold request took 2.999 seconds. Timed requests took 1.346, 1.353 and 1.316 seconds. The withdrawal response took 12.067 seconds and showed zero payment links, zero pattern links and the unavailable notice. Both runs exercised the same synthetic population.

### Live ranking and pattern eligibility

The original chain and pattern queries reached PostgreSQL state `57014` after 5.520 and 5.439 seconds. The replacement queries selected the two dated USD payment pairs in 2.796 seconds and proved the unfiltered pattern population empty in 0.503 seconds. The chain lookup uses the same current funding admission as the tree. It continues past excluded candidates and ranks the qualifying final payments in each currency. The pattern check still runs the complete registered calculation when a committee or coded expenditure filing could qualify.

The two ranking indexes occupied 108,642,304 bytes (103.6 MiB) together on the million-transfer fixture. The fixture has one currency and no qualifying pattern inputs. Sparse eligible chains and large committee or coded-expenditure populations still need a separate volume control.

A cold smoke request returned all five pattern counts but timed out on the chain calculation while the volume compiler and full local browser suite ran together. With the compiler running alone, two requests returned all four payment links and five counts in 9.370 and 5.734 seconds. The live calculation can still reach the reader deadline under combined load.

The full withdrawal check opened the cold published page in 2.746 seconds and the three timed pages in 0.735, 0.655 and 0.646 seconds. After withdrawal, the live homepage opened in 6.117 seconds before rebuild and 5.145 seconds during rebuild. The replacement build took 341.653 seconds and served the new page in 0.928 seconds. Every phase matched the four payment links ranked independently from the fixture transfers, opened all original filing locators and returned five zero pattern counts. The old shared URL refused the stale edition.

### Sparse chains and qualifying pattern populations

Build the web application with `npm run build`. With the local database environment set and no owned volume fixture active, run `.local/python/bin/python -m scripts.volume prepare --homepage-stress` and then `.local/python/bin/python -m scripts.volume homepage-stress`. The command uses the ordinary five-second reader deadline and production HTTP path without a publication receipt. It exits nonzero when a live homepage calculation is unavailable. Run `.local/python/bin/python -m scripts.volume cleanup` after retaining the measurement.

The fixture keeps 1,000,000 transfers, 120,000 sources and 20,000 organizations. Transfers ordinarily flow from a payer with no receipts to one fictional committee. Two authored outgoing payments continue from one of those committees. An independent read of the original transfers identifies both ranked pairs and 9,999 committees with one positive documented payer each. Those committees meet the registered concentration threshold at 100% in USD.

| Check | Result |
| --- | --- |
| Live chain ranking | PostgreSQL `57014` in 5.001 seconds. There were 757,474 dated candidates ahead of the latest qualifying outgoing payment. The reader currently advances eight candidates at a time. |
| Committee count | PostgreSQL `57014` in 5.213 seconds while counting current committee classifications. |
| Pattern eligibility | PostgreSQL `57014` in 5.004 seconds. The probe starts by looking for a current committee classification. |
| Full pattern calculation | PostgreSQL `57014` in 5.043 seconds when exercised separately from the eligibility probe. |
| Production homepage | HTTP 200 in 12.538 seconds. Both sections showed their unavailable message. The page kept the race selector and research link. It returned no ranked payment citations or pattern counts. |

A repeat returned HTTP 200 in 12.099 seconds and the same two unavailable notices. All four database statements again reached the reader deadline. A separate check of the default fixture generated rows across the 20,000-organization wrap and matched their original payer and payee IDs and all 40,000 organization attributes.

The fixture demonstrates separate limits in finding eligible payments, checking the committee population and calculating positive counts. Completing a future stress run requires both ranked pairs with their original filing locators and all five pattern counts, including 9,999 organizations for the single-source committee label.

#### Live reader repair

The sparse lookup now uses raw funding adjacency to skip candidates that cannot connect, then applies current admission to both steps. It returned the two independently ranked pairs in 2.503 seconds on the first repair checkpoint and 3.586 seconds in the combined run. The homepage opened all four original filing locators.

The combined run matched all 9,999 committee IDs in 2.953 seconds. The homepage took 8.545 seconds and displayed 9,999, 0, 0, 0 and 0. The first 25 ledger organizations and their continuation link opened in 4.707 seconds. A displayed citation resolved to its original locator. The count excludes calendar, coded expenditure and contributor cases from the proof by checking whether their input can exist. It returns to the complete calculation when multiple payers or incomplete raw amounts prevent the proof.

A second combined run verified the same responses. The chain query took 4.069 seconds, the count took 2.506 seconds, the homepage took 13.286 seconds and the cited ledger page took 5.608 seconds. Each of the two calculations stayed within its five-second database deadline.

After withdrawing the first possible witness, the live homepage retained both chains and 9,999 qualifying committees through another current receipt. After withdrawing all receipts into the intermediary, it returned zero chains and 9,998 committees. Releasing the receipts restored both pairs and 9,999 committees. This volume check covers the proven concentration-only population. Large populations with mixed qualifying methods still need a separate timing control.

The original dense fixture's cold homepage omitted the chain links. The isolated chain query returned the correct pairs in 4.443 seconds. The candidate reader was reopening filing and entity admission for the payments and their receipts. After switching to a single admission pass per batch, the page opened in 6.053 seconds with four verified original filing locators and five zero counts.

On the final sparse run the chain query took 2.013 seconds and the complete count took 2.656 seconds. The homepage opened in 8.047 seconds with both calculations available. The cited ledger opened in 5.760 seconds, with the first 25 expected organizations and a verified original filing locator. Withdrawing and releasing receipts repeated the expected changes in both calculations.

### Mixed-method homepage

Build with `npm run build`, prepare the disposable fixture with `.local/python/bin/python -m scripts.volume prepare --homepage-mixed`, and measure it with `.local/python/bin/python -m scripts.volume homepage-mixed`. The check uses the live reader with the ordinary five-second statement deadline and returns a failing exit status when the homepage cannot display an exact result. Run `.local/python/bin/python -m scripts.volume cleanup` to remove the disposable fixture.

Four authored payments replace four ordinary lines in the sparse fixture, retaining one million transfers. Two additional committees introduce a dated formation, a scheduled election, two different payers, and a filed independent expenditure with a support code. The expected counts are 10,001 single-source committees and one organization each for recent formation, post-election disclosure, multi-step chains and pass-through spending. Withdrawing the coded expenditure removes the final two matches and keeps the other counts. The test follows the original expense citation before withdrawal, during suppression and after release.

The 19-transfer control matched all five methods. It returned 17 single-source committees, one formation match at 14 days, one post-election disclosure at three days, and one match each for the multi-step and pass-through methods. The two receipts to the spender total USD 120. The dominant payer and the coded spending each represent 83.3333%. The control verified the three-link evidence path and saw the two expenditure-based matches disappear and return with withdrawal and release.

On the final million-transfer run the full registered pattern query reached PostgreSQL state `57014` in 5.061 seconds before withdrawal and 5.063 seconds after it. The production pages opened in 12.329 and 10.079 seconds, respectively. Both reported the pattern calculation unavailable, retained the race selector and research link, and opened all four current ranked payment citations. The coded filing locator disappeared after the withdrawal and returned after release in both the reader projection and HTTP. The test returned exit 1 because the live counts were unavailable for comparison with the independently verified expectations.

Earlier attempts recorded HTTP 500 twice. One ranked payment citation failed while a separate local fixture query was running. The first HTTP request for the coded filing after release also failed on a later isolated run. The production logs recorded statement timeouts while resolving filing directory entities. The final run opened every citation it checked. The source-only directory query after an edition change needs an independent timing control.

#### Count-only and directory probe

On the prepared mixed fixture, run `.local/python/bin/python -m scripts.mixed_pattern_count_probe`. The prototype counts distinct qualifying organizations before and after withdrawing the coded expenditure. It uses the registered thresholds and current reader projections. The normal probe uses the five-second deadline. A separate diagnostic retry allows up to 90 seconds to verify the counts, without changing the web reader deadline. The command also times the filing directory immediately after withdrawal and release.

The count-only and registered queries matched on the 19-transfer control before withdrawal, after withdrawal and after release. The million-transfer query timed out at both the five-second and 90-second limits in both states. Exact million-transfer counts and the corresponding ledger remain unverified for this prototype.

| Independent million-transfer check | Result |
| --- | --- |
| Complete admitted-transfer projection | `57014` in 5.011 seconds |
| Complete expenditure diagram projection | `57014` in 5.023 seconds |
| Admitted transfer keyed by the coded assertion | One row in 1.577 seconds |
| Expenditure diagram keyed by the coded filing source | `57014` in 5.013 seconds |
| Expenditure diagram keyed by the coded assertion | The filed support indicator and independent-expenditure flag in 2.898 seconds |
| Filing directory immediately after withdrawal and release | 2.358 and 4.047 seconds, with no directory entities for that filing |
| Production filing before withdrawal, after withdrawal and after release | HTTP 200 in 7.578, 7.070 and 7.274 seconds. The locator appeared, disappeared and returned in that order. |

The follow-up is to select the calendar, coded filing and recipient candidates before expanding admitted transfers. The diagram can read the known assertion under the deadline. The next test should check the complete set of candidate assertions obtained from filed inputs. The earlier filing-directory timeout did not recur in this run and remains a separate latency risk.

#### Candidate-first mixed patterns

On the prepared disposable mixed fixture, run `.local/python/bin/python -m scripts.mixed_pattern_candidate_probe`. The diagnostic uses the existing no-login lookup role for raw candidate discovery. The regular demonstration role resolves each selected citation. Candidate IDs cover calendar filings, coded expenditures and their possible receipt paths. Unambiguous committee buckets use a positive admitted witness. Ambiguous buckets use all admitted rows and include contributor totals.

| State | Count and selected evidence query | Exact counts in order: single source, formation, post-election, multi-step, pass-through | Reader locators |
| --- | ---: | --- | --- |
| Before withdrawal | 4.410 s | 10,001 / 1 / 1 / 1 / 1 | Six in 6.745 s across six statements |
| Coded assertion withdrawn | 4.738 s | 10,001 / 1 / 1 / 0 / 0 | Five in 5.959 s across five statements |
| Released | 4.520 s | 10,001 / 1 / 1 / 1 / 1 | Six in 6.368 s across six statements |

The coded expenditure's basis locator returned in 0.500 seconds, disappeared in 0.454 seconds and returned again in 0.514 seconds. The 19-transfer mixed and paired-disclosure controls agreed with the registered methods on exact populations and citation pointers through suspension and release. The million-transfer proof covered the two authored committees and the complete organization counts, with locators checked against the raw authored records.

Earlier candidate runs varied around the five-second boundary. Processing all witness rows through the detailed filing lookup increased work. The final query only expands the union of detailed assertion keys and shares the admitted organization population when checking endpoints. An earlier batched locator query reached the five- and 30-second deadlines. The final checks resolved basis locators using one statement per key and the normal per-statement deadline. The production homepage and ledger still use their current live mixed-method calculation while the candidate path is tested for reader permissions, full ledger rows and timing headroom.

#### Mixed-pattern count and ledger overlap

Run `.local/python/bin/python -m scripts.mixed_pattern_candidate_probe --headroom` on the prepared mixed fixture. It attempts three isolated counts, three isolated ledgers and two simultaneous count-and-ledger pairs. Every statement has a five-second deadline. The ledger checks all 25 organization IDs, their USD values and their 2,500 receipt pointers. The independent fixture query supplies the first page IDs. This measures page evidence loading once the IDs are known.

| Candidate query | Isolated count | Isolated ledger | Both overlapping count and ledger pairs |
| --- | --- | --- | --- |
| Initial query | Two passed, one timed out | Two passed, one timed out | All four statements timed out |
| Keyed buckets and witness retry | Two passed, one timed out | Three passed | Three passed, one ledger timed out |
| Keyed buckets, shared registration and 32 MiB query work memory | 3.069–3.103 s | 3.103–3.244 s | Counts in 3.685 and 3.655 s. Ledgers in 3.726 and 3.694 s. |

The revised query scans the raw receipt population to certify simple buckets, then fetches ambiguous receipts and replacement witnesses by recipient. The registered calendar and organization classification use the same attribute scan. A grouped candidate read requests 32 MiB of work memory per eligible operation. Interactive integration still requires a role-restricted interface, candidate cursor selection and HTTP timings under the ordinary reader.

The revised count and evidence query took 3.051, 3.135 and 3.260 seconds before withdrawal, during suppression and after release. All population counts, selected evidence and reported values matched. The comparison covered the 14-day formation, three-day post-election disclosure, three-step chain, and the 100.0000% and 83.3333% receipt or spending shares. The coded locator appeared, disappeared and returned through the reader.

#### Live mixed-pattern counts and ledger

Run `.local/python/bin/python -m scripts.volume homepage-mixed` with a production build and a prepared mixed fixture. It checks the live homepage, formation ledger and coded filing before withdrawal, during suppression and after release. The first two committee ledger pages each reconcile 25 organization IDs and 2,500 assertion-to-filing pointers with the authored fixture.

The reader uses current publication admission and stable organization cursors. It loads evidence after page selection without recounting the whole population. The demo login cannot access the underlying core schema. The official login receives null from the synthetic reader routine.

| Fixture state | Count query | Homepage HTTP | Formation ledger HTTP | Coded filing |
| --- | ---: | ---: | ---: | --- |
| Before withdrawal | 2.822 s | 5.573 s | 4.473 s | HTTP 200 with locator |
| Expenditure withdrawn | 3.038 s | 5.697 s | 4.603 s | HTTP 200 with locator absent |
| Released | 2.936 s | 5.661 s | 4.558 s | HTTP 200 with locator restored |

The counts were 10,001 single-source committees and one match for each remaining method. The withdrawal reduced the multi-step and pass-through counts to zero. All four ranked payment citations resolved in each state. The two committee ledger pages took 4.711 and 4.765 seconds. The live HTTP times exceed the three-second published homepage target. This run used the live reader without an active edition build.

#### Shared pattern registration scope

The shared projection reuses the admitted entities and redirects already read by the pattern query. The underlying view is restricted to the lookup role, current documented registration fields and visible sources. Both web reader roles lack direct access.

| Fixture state | Baseline count | Shared count | Baseline homepage | Shared homepage | Shared formation ledger | Coded filing locator |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| Original | 2.789 s | 2.295 s | 5.454 s | 4.984 s | 1.895 s | Present |
| Withdrawn | 2.726 s | 2.201 s | 5.374 s | 4.912 s | 1.893 s | Hidden |
| Released | 2.783 s | 2.221 s | 5.337 s | 5.045 s | 1.893 s | Present |

Counts and all four ranked filing links matched in each state. The updated committee pages took 3.335 and 3.316 seconds and returned all 5,000 original assertion-to-filing pointers. These measurements used the live reader before the next edition build.

During the two builds' organization-comparison phases, a fresh reader served the homepage and formation ledger together. The baseline took 9.069 seconds for the homepage and 5.790 seconds for the ledger. The shared projection took 8.663 and 5.284 seconds. Both homepages returned all five restored counts and four ranked payment links. Both ledgers returned the expected organization and filing links. Earlier comparison-phase timeouts remain part of the workload record.

The restored edition published in 525.785 seconds. The published homepage opened in 0.422 seconds with exact counts and ranked links. Both committee pages matched all 5,000 filing pointers in 3.329 and 3.232 seconds. The four other ledgers opened in 1.860–2.321 seconds with their original payment and registration locators. The coded filing showed its restored locator.

#### Concurrent reads during mixed edition compilation

With the coded expenditure withdrawn, the homepage returned the exact changed counts in 7.579 seconds and its filing returned without the coded locator in 6.539 seconds while the compiler streamed records.

At the compiler's full pattern calculation, a concurrent formation ledger request reached the database deadline and returned HTTP 500. The homepage counts still matched in that pair. Restricting the ledger to its selected method removed the ledger failure in subsequent pairs. Cold homepage counts still timed out in two of those pairs. Splitting concentration and the remaining methods into separate homepage statements passed one of two pairs and introduced a separate ranked-chain timeout.

The live reader uses the selected method for ledger reads and shares a successful mixed count by edition. After one homepage populated that edition, two overlapping homepage and formation ledger pairs returned the exact withdrawn counts, all four ranked payment links and the expected formation evidence. The homepages took 5.174 and 5.123 seconds and the ledgers took 5.847 and 5.896 seconds. The compiler's full pattern calculation remained active throughout. Cold count availability under that combined load still needs verification.

Three fresh server processes subsequently returned the exact counts and ranked links in 10.272, 11.820 and 11.558 seconds while formation ledgers opened in 6.751, 8.177 and 8.177 seconds. Each next homepage returned in 5.038, 5.071 and 5.014 seconds with the same edition's counts available. The compiler reached the 900-second diagnostic limit without an edition receipt. Its last observed statement was the full unfiltered pattern calculation. After cancellation and release, the live homepage restored the original counts in 9.689 seconds and the coded filing showed its locator in 8.070 seconds.

#### Compiler pattern evidence batches

The isolated batch probe computed all five populations in 3.114 seconds. The first batches of 25, 250 and 500 organizations took 1.856, 2.649 and 2.639 seconds. The complete read generated 10,005 method rows in 21 batches. Its evidence statements took 57.538 seconds in total and returned 1,000,007 filing pointers, including pointers shared across methods. Every single-source receipt pointer and displayed share matched an independent query of the authored fixture. The cumulative statement time excludes the independent comparison and publication work.

The compiler reads those populations once in its repeatable-read snapshot and verifies that each evidence batch covers the expected organizations and methods. It retains the existing redistribution checks and the requirement for a complete homepage. Compiler sessions without lookup-role access use the original reader query. The interactive reader retains its 25-organization evidence limit.

With the coded expenditure withdrawn, the complete compiler published in 633.207 seconds. The stored homepage contained 10,001 single-source committees and one match each for formation and post-election disclosure. The reader continued to show zero multi-step and pass-through matches and hid the coded locator. During compilation the homepage and filing opened in 8.016 and 6.847 seconds. Two further overlapping homepage and formation ledger pairs passed during funding-tree compilation. The published homepage opened in 0.473 seconds. Releasing the expenditure invalidated that edition and the live homepage and filing restored the original counts and locator in 7.838 and 5.966 seconds.

The first release rebuild stopped in the organization comparison query at PostgreSQL's 1,570,000 KiB temporary-file limit. The compiler had expanded the scoped transfers a second time to build committee receipt traces. The comparison now derives committee layer evidence from the donor groups already used in that comparison and carries the numeric peer fields through ranking separately from the evidence. Its existing recipient, currency, scope, cycle and depth rules still apply.

The revised comparison returned 80,018 rows in 22.926 seconds at the same disk cap with 128 MiB of query work memory. The original query still reached the cap at that memory setting. The compiler uses the measured setting only for the comparison cursor and restores its normal memory setting before continuing.

During that comparison phase on the release rebuild, both formation ledgers and all ranked chain links remained available. Both cold homepage counts reached the five-second statement limit inside receipt admission. The homepage showed the calculation as unavailable. The next reader check isolates the current-transfer join for these receipt witnesses.

The release rebuild completed in 873.787 seconds. Its compiled counts were 10,001 single-source committees and one match for each of the other four methods. The previous withdrawn receipt was invalid after release. The replacement homepage opened in 2.601 seconds with all four ranked payment links. The coded filing opened with its original locator. The watch-feed HTTP checks on the paired fixture also passed redistribution, freshness and reader-limit controls. Node emitted its experimental SQLite warning during compilation.

#### Published pattern ledgers

With a production build and a current compiled edition of the million-transfer mixed fixture, run `.local/python/bin/python -m scripts.volume homepage-mixed-published`. The check validates the receipt and its compiler revision, follows all five homepage pattern links and reconciles the first two committee pages with the authored receipts. It checks the other ledgers against the compiled evidence and opens their cited filings at the original payment or attribute locators.

Before the fix, all five published pattern links returned HTTP 500 in 6.233–6.857 seconds. A positive compiled count sent the ledger to the full population query, which reached the five-second database deadline. Published and live unfiltered ledgers now share the method-specific reader and its 25-organization pages.

Across two runs the restored edition returned the exact five counts in 0.497–0.558 seconds and all four ranked payment links opened at their reported locators. Both committee pages opened in 5.023–5.841 seconds and matched all 5,000 assertion-to-filing pointers per run. The other four ledgers opened in 3.122–3.947 seconds. Their ten citations matched the compiled source pointers and opened the original payment and registration locators.

The first ledger retest exposed a separate filing timeout. The registered filing objective query exceeded five seconds when the source had one directory entity. Materializing the current and archived objective rows before joining the directory returned in 1.674 seconds for that filing. The final HTTP check opened the same filing and verified its registration anchor.

#### Organization profiles from published ledgers

Add `--verify-profiles` to the published ledger check to follow a committee, a recent formation and a multi-step chain entry into their profiles. The optional check returns a failing exit status if a profile cannot open. The homepage counts, ledger pages and filing citations are checked on the same run.

The three sampled profiles returned HTTP 500 in 6.874–7.317 seconds across two runs. The optional check reproduced all three failures and verified the homepage counts, 5,000 committee filing pointers and ranked payment locators in the same run. The initial profile relationship statement reached the five-second database deadline. Passing candidate IDs to the existing edge projection still reached the limit. A read-only prototype selected admitted relationships before loading their current transfers as a batch and returned the expected 50, two and three rows in 2.917, 2.199 and 2.527 seconds.

Five separate statement probes on the sampled committee also reached their five-second limits. They covered transfer totals, diagram marks, pattern labels, peer comparisons and the receipt trace. The relationship prototype is recorded in the [profile checkpoint](../implementation-plan.md#organization-profiles-from-published-pattern-ledgers). Full profile availability is still open.

With the candidate relationship, receipt and compiled profile readers, the million-transfer edition published in 543.614 seconds. The homepage returned in 0.432 seconds with exact counts and four verified ranked payment pointers. Both committee pages matched all 5,000 authored filing pointers. The three linked profiles still returned HTTP 500 in 8.831–8.883 seconds. The reader log recorded the five-second timeout in the source list query. A separate disclosure query also reached that deadline. The paired production profiles and their filing links passed with the candidate reader.

The prepared source list reached dated disclosure for all three profiles. Separating transfers from typed disclosure details returned all facts in 3.661–3.780 seconds across six measured reads. One source withdrawal changed the sampled committee's transfer facts from 100 to 99 and release restored 100. The removed fact matched the original signed amount and filing locator. Invalidation of the prior compiled receipt still sent all three profile requests to the live diagram query, which reached its statement deadline.

The completed replacement edition published in 565.771 seconds. The homepage passed in 0.430 seconds, with the exact five counts and four ranked filing links verified. Both 25-organization committee pages matched all 5,000 filing pointers. The committee, formation and chain profiles returned HTTP 200 in 11.223, 10.887 and 12.035 seconds. Those profiles matched 100, two and three filing pointers, respectively, and opened one filing each at its original locator. Each profile exceeded the two-second target.

An isolated live diagram probe used separate sets for amended families and current reviews. The full currency count was 1,000,000, 999,990 and 1,000,000 before withdrawal, during withdrawal and after release. The selected payer's transfer count went from 100 to 99 and back to 100. The probe returned the same USD 263.64 and USD 541.42 cutoffs and the same selected payer totals as the canonical result in all three states. It took 2.698–2.933 seconds. The canonical query took 6.683–7.813 seconds with a diagnostic 20-second cap. The probe is outside the reader.

The live reader now uses that basis for synthetic organization diagrams without a current compiled edition. The real reader login matched 50, two and three marks, including the original assertion IDs, currency bands and small-share flags. The marks took 2.420, 2.536 and 2.428 seconds. All three complete page requests still failed with the prior receipt invalidated. The reader log placed those failures in the pattern-label query.

The next build reused the current pattern counts and bounded evidence pages. Under the reader role those queries matched 126 evidence pointers across the three profiles in 3.290–3.397 seconds per profile. All three full requests advanced to the peer-comparison statement and reached its five-second limit. The smaller paired profile passed after invalidation and kept its pattern and filing links.

While the compiler was rebuilding the million-transfer edition, the live diagram reads matched all 55 marks in 2.293–2.315 seconds per profile. The live label reads matched all 126 filing pointers in 3.512–3.637 seconds per profile. The checks ran sequentially alongside the compiler.

The rebuilt edition published in 561.561 seconds. The three profile requests returned HTTP 200 in 11.660–14.064 seconds and matched all 105 profile filing pointers. The homepage counts, ranked citations and both 25-organization committee pages passed. This run includes concurrent local verification activity.

During that rebuild, the specialized comparison prototype matched all 22 canonical rows and their filing evidence before withdrawal, during withdrawal and after release. Its statements took 4.127, 4.045 and 3.800 seconds. The canonical reference used a diagnostic deadline, returning in 15.513, 15.059 and 14.421 seconds.

With the comparison path wired and the previous receipt invalidated, the committee, formation and chain profiles returned HTTP 200 in 21.568, 17.943 and 18.657 seconds respectively. Each opened a cited filing. Those requests used a 45-second diagnostic HTTP deadline and the unchanged five-second database statement deadline. The full profiles still exceed the normal 15-second verification deadline.

The comparison edition published in 625.076 seconds. Its committee, formation and chain profiles returned in 12.039, 10.961 and 12.413 seconds. The verification matched all 105 profile filing pointers, opened one filing from each profile and passed the homepage and ledger checks.

On the same compiled edition, reusing the profile's already-read source pointers reduced the three observed times to 11.170, 10.173 and 11.535 seconds. All 105 profile pointers and the homepage and ledger checks still matched.

#### Compiled transfer history for organization profiles

The compiler selects current reviewed transfer families before loading their eligible historical filing versions. On the million-transfer fixture that statement returned 1,000,000 transfer inputs in 4.398 seconds. The indexed prototype matched the live amounts, currencies and filing locators across three profiles and two dates. Its lookup and date calculation took 0.4–1.9 milliseconds. The live transfer statement took 1.757–2.058 seconds. These timings cover transfer facts alone.

Withdrawing one filing changed the selected committee's current disclosure from 100 transfer facts to 99. Release restored 100. The compiler input and live reader agreed on every fact, and the removed record matched the authored amount and locator. The fixture does not contain transfer amendments or separate site release clocks. The paired fixture exercised both clocks and the amended-filing test verified that revised amounts become visible only on their release day.

The final compiler published a current receipt in 627.692 seconds. The SQLite index grew from 2,612,191,232 to 2,898,829,312 bytes. Both builds ran alongside different local verification work.

The published committee, formation and chain profiles returned HTTP 200 in 8.477, 8.386 and 9.756 seconds. The homepage returned in 0.437 seconds with exact counts and four ranked filing pointers. The two committee ledger pages matched all 5,000 filing pointers. The profile check matched all 105 pointers and opened one cited filing from each profile.

A separate check requested May 6, 2025 as the comparison day on the same edition. The profiles returned in 9.075, 8.568 and 9.932 seconds. Their dated disclosure tables matched the live amounts and all 105 current filing locators. The chosen-day columns contained no transfers because this fixture lacks the per-transfer site release clock used to admit earlier facts.

#### Compiled registration details and typed filings

The next current receipt published in 605.603 seconds. The index retained 50,007 organization attributes and grew by 8,744,960 bytes. The million-transfer fixture has no typed entries. The paired edition retained six typed entries, and the additional event control checked both displayed filing links and clocks through withdrawal and release. The selected profile retained the prior formation date until its amendment's first publication day. The restricted-source and equal-rank redirect controls kept the live selection when a compiled result could not preserve it.

The committee, formation and chain profiles returned HTTP 200 in 6.794, 6.749 and 7.977 seconds. The check matched all 105 profile filing pointers, five homepage counts, four ranked filings and 5,000 committee ledger pointers. A separate dated check matched the live values and source locators for three, five and three registration attributes. The compiled details statements in those requests each took less than one millisecond at the logged precision.

#### Source lookup for organization and campaign profiles

Selecting admitted filing IDs enabled an indexed source lookup. The paired source matched before withdrawal and after release, and the production campaign and organization paths kept all their ordered source links. The million-transfer lookup matched the existing first 50 filing records even with 2,500 candidate IDs. Twelve bounded official source lists matched the previous query. Both timed readers used the same compiled edition.

The committee, formation and chain profiles returned HTTP 200 in 6.095, 6.008 and 7.319 seconds. All 105 profile filing pointers and both 25-organization ledger pages matched. The homepage returned in 0.424 seconds with all five counts and four ranked filing pointers. The timed HTTP source statements took 0.406–0.419 seconds with selected filing IDs and 1.126–1.181 seconds with the original lookup.

#### Live profile withdrawals and pattern batches

With the compiler active, the committee profile showed 99 exact transfer facts after withdrawal and 100 after release. Those pages took 24.071 and 21.712 seconds. The formation and chain profiles took 18.360 and 20.150 seconds after release. The reader refused the compiler's withdrawn receipt and returned 100 current transfer facts in 16.900 seconds. The withdrawn build ran for 649.198 seconds. Each writer operation took 2.8 milliseconds from the statement through commit, which bounds its lock wait. Peak sampled local-volume consumption above the starting point was 10,035,200,000 bytes while the rebuild and diagnostics ran.

The next reader fetched the first live label batch and its population counts in one 2.707-second statement. Two warm requests reused those counts and fetched their evidence in 1.152 and 1.190 seconds. The full profiles opened their cited filings in 23.928, 18.198 and 22.152 seconds during the corrective rebuild. Those observations used a 35-second diagnostic client. The normal 15-second live verification deadline remains open.

#### Compiled relationship pages and signed totals

The compiler reconciles the reader's relationship population against the export-eligible assertion set. A complete current edition supplies the first 50 relationships per organization, their filing fields and complete directional totals in each original currency. The reader calculates documentation age on the selected day using the existing policy. Missing eligibility or a stale receipt sends the request through the live reader.

The million-transfer edition built in 647.899 seconds. It stored 499,956 distinct selected relationships, the same number of diagram filing inputs and 20,005 directional totals. SQLite grew from 2,907,574,272 to 3,279,257,600 bytes. The paired cases matched the live relationship, filing and age fields on two selected dates. A signed withdrawal control preserved distinct incoming, outgoing and self totals and kept the undisclosed line in the incoming count. The restricted edition omitted all three inputs and the coverage marker.

The published committee, formation and chain profiles returned in 5.458, 4.464 and 5.487 seconds. The check matched all 105 profile filing pointers, both ordered committee ledger pages, the original locators for four ranked payments and all five homepage counts. The selected original filing opened at its expected locator. A separate three-profile HTTP run matched 55 future-dated labels on January 1, 2022 and 55 dated labels on December 7, 2026. It opened the original filing on both dates. The reader log showed only the compiled relationship age statement, which took 1–8 milliseconds. These observations put the profiles above the two-second target.

#### Compiled organization overviews

The synthetic edition retains the published identity, display attributes, current filed events and identifiers in the existing display order. Redirect lookups, restricted editions and equally ordered attributes use the live queries. A paired merge and split exercised those paths through the same profile URL. The recorded event opened at its original filing locator. A separate withdrawn event check matched two dated links before and after release and zero while withdrawn. The official and restricted synthetic production reads passed.

The current million-transfer edition built in 668.551 seconds. It holds all 20,002 overviews with 9,584,001 compressed payload bytes. The SQLite index grew by 11,489,280 bytes to 3,290,746,880 bytes. The published committee, formation and chain profiles returned in 3.244, 3.182 and 4.181 seconds. The check matched 105 profile filing pointers, 5,000 ordered committee ledger pointers, four ranked payment filings and all five homepage counts. The published profile target remains two seconds.

#### Compiler temporary storage and source metadata

The first source metadata rebuild exceeded its 2,040,000 KiB PostgreSQL temporary-file limit on the profile relationship statement. The reader kept the previous edition. The revised statement validates all admitted assertions and serializes only the retained relationship and diagram fields. At that limit, it matched every stored relationship, diagram and directional total byte for byte. A 64 MiB control verified that the optional relationship inputs and coverage marker stayed empty. An injected limit after a partial write verified the production homepage, ledgers, profiles and filing links through the live profile fallback. Explicit record cleanup works with the index compiler's disabled SQLite rollback journal.

The compiler retains admitted attachment IDs, the latest filing coverage date and the versioned source attribution pointers. A paired fixture forced the latest filing and the credited source to change together. The homepage and organization profile agreed while the receipt was invalidated and after recompilation. Release restored the date and the original event filing locator. Restricted synthetic and bounded official reads followed their existing paths.

The full million-transfer retry finished in 659.755 seconds under a 2,035,000 KiB PostgreSQL temporary-file limit. The current receipt retained 20,002 profile attachment pointers. The SQLite index increased from 3,290,746,880 to 3,290,931,200 bytes. On the shared local volume, the one-second free-space samples showed a peak increase of 9,953,280,000 bytes in used space and a minimum of 6,717,440,000 bytes free. These samples include concurrent local verification work.

The published committee, formation and chain profiles took 2.588, 2.590 and 3.537 seconds. The homepage returned in 0.120 seconds with all five counts and four ranked filing links. Both committee ledgers matched 5,000 ordered filing pointers, and the three profiles matched all 105 expected filing pointers. The selected filing locator passed.

A separate traced production run confirmed that the three profiles used the compiled coverage, attribution and attachment IDs. The source statements took 4–8 milliseconds. The cold committee request took 4.066 seconds and the two warm profiles took 2.813 and 3.193 seconds in that run. The remaining receipt trace took approximately 1.1 seconds on the sampled committee and 1.8 seconds on the chain profile.

#### Concurrent cold edition checks

On the same million-transfer receipt, two concurrent cold profile requests returned in 5.035 and 5.467 seconds across two runs. Next issued four canonical version queries per run. With the in-flight read shared only across identical database snapshots and days, both profiles returned in 4.133 and 4.207 seconds with one version query per run. Both profiles verified the current edition and filing links. The official production path passed. A controlled timeout let a second snapshot reader compute its own version. The paired withdrawal control checked that a request opened on the prior snapshot still received its edition while later requests used the withdrawal's edition.

The complete million-transfer HTTP check passed on the same receipt. The committee, formation and chain profiles took 2.636, 2.554 and 3.483 seconds. The reader matched all five homepage counts, four ranked filings, 5,000 committee ledger pointers and 105 profile filing pointers. The homepage opened in 0.116 seconds.

#### Compiled committee receipt traces

The compiler uses the existing bulk trace calculation for unfiltered profiles on an eligible synthetic edition. The live reader handles an ambiguous organization classification, filtered trace or incomplete filing set. The paired production check matched the original receipt locators at each step, including a self-transfer cycle in EUR and unknown shares in USD. The unfiltered trace moved from five to four steps during withdrawal and back to five after release. The filtered explorer preserved its independently scoped filing set. Restricted synthetic and official production paths passed.

The million-transfer build took 681.458 seconds. It retained 10,003 steps and 999,998 filing pointers for 10,001 committees. The compressed payloads occupied 50,413,847 bytes and enlarged SQLite by 54,218,752 bytes. The shared local volume peaked at 10,280,960,000 additional bytes used from the start of compilation to receipt publication, with at least 16,220,160,000 bytes free in the one-second samples.

The warmed committee, formation and chain profiles took 1.486, 1.431 and 1.709 seconds. The benchmark matched all 105 cited profile filings, 5,000 committee ledger pointers, four ranked filings and five homepage counts. The selected source opened at its filing locator.

A separate production trace confirmed that each profile used the compiled receipt records and linked all their filing pointers. The cold committee profile took 2.747 seconds. The warm formation and chain profiles took 1.863 and 1.429 seconds. The two concurrent cold profile requests completed in 3.032 and 2.984 seconds across two trials, each with one canonical version calculation.

#### Live committee receipt traces during republication

The live receipt query prepares visible identities, redirects and organization classes once and reuses them across the three levels. Paired and million-transfer controls matched the receipt rows, original-currency shares and filing pointers. Production HTTP exercised the paired synthetic profile and explorer through withdrawal and release. The official reader kept its separate records and could not read synthetic receipts.

The production profile requests used the five-second SQL statement limit and a 35-second HTTP client to measure the full response. A source withdrawal and release overlapped the offline rebuild. The reader reconciled the displayed figures and filing links against the current database within each publication state.

| Million-transfer profile | Time | Exact transfer facts |
| --- | ---: | ---: |
| Committee before rebuild | 18.925 s | 100 |
| Committee during withdrawal and rebuild | 21.860 s | 99 |
| Committee after release during rebuild | 20.004 s | 100 |
| Formation profile after release during rebuild | 18.123 s | 2 |
| Chain profile after release during rebuild | 19.670 s | 3 |
| Committee after the overlapping rebuild | 16.798 s | 100 |

The restored filing opened at its original locator. The live receipt statements finished in 0.727–1.137 seconds. The full profiles exceeded the 15-second target. Writer statement and commit took 3.3 milliseconds for withdrawal and 3.6 milliseconds for release. These measurements bound lock wait within each transaction. Including the local connection, the transactions took 8.4 and 11.0 milliseconds.

The overlapping compiler completed in 714.294 seconds. Its snapshot preceded the release. The reader rejected the resulting receipt and served the released facts. The shared local volume used 11,100,160,000 additional bytes at peak, with 14,909,440,000 bytes free at the lowest one-second sample.

The released edition rebuilt in 692.802 seconds with a 3,345,149,952-byte SQLite index. Sampled peak additional disk use was 9,953,280,000 bytes. The released homepage returned in 0.121 seconds. All five counts, four ranked filings, 5,000 ledger pointers and 105 profile pointers matched. The committee, formation and chain profiles took 2.002, 1.473 and 1.745 seconds. The committee exceeded the two-second target in that run.

#### Bounded live filing reads

Opening the authored beneficiary-only filing returned HTTP 500 on the existing reader. The default `api.filing_fact_clock` plan reached the five-second statement limit. Disabling nested loops returned the same two clocks in 0.224 seconds. The full bounded reader plan returned them in 0.153 seconds. The paired production control followed the beneficiary entry link from both organizations, checked the original locator and repeated the check after withdrawal and release.

Objective candidates now start with reviewed source IDs. The beneficiary reader can skip its filing and endpoint joins when there are no reviews. The separate controls preserved the original typed rows, locators and rights checks. The three million-transfer beneficiary queries took 0.030–0.035 seconds with the review presence check, compared with 0.368–0.412 seconds in the controls.

The dated transfer query reuses the receipt candidate's admission step. The three volume samples matched 105 transfer facts and their original clocks, amounts and locators. The revised transfer queries took 1.456–1.507 seconds compared with 2.011–2.661 seconds for the existing live reader.

| Million-transfer profile | Time | Exact transfer facts |
| --- | ---: | ---: |
| Committee before rebuild | 16.083 s | 100 |
| Committee during withdrawal and rebuild | 19.137 s | 99 |
| Committee after release during rebuild | 17.503 s | 100 |
| Formation profile after release during rebuild | 14.915 s | 2 |
| Chain profile after release during rebuild | 16.216 s | 3 |

The released filing opened at its original locator. The committee requests included redirects at 1.019–1.065 seconds. The formation and chain redirects took 0.005–0.007 seconds. Withdrawal took 4.2 milliseconds from the statement through commit, and release took 2.5 milliseconds. With the local connection included they took 7.2 and 5.5 milliseconds. The PostgreSQL log reported no lock waits at the one-millisecond reporting threshold.

Two simultaneous requests during the same rebuild returned the same 100 committee facts and two formation facts with every filing pointer. They took 18.952 and 18.984 seconds. Both comparisons completed inside the five-second SQL statement limit. Both complete responses exceeded the 15-second live target.

Two writer transactions then overlapped during the same rebuild. The second withdrawal took 2.1 milliseconds and an independent accepted review took 6.9 milliseconds from statement through commit. The subsequent release took 2.6 milliseconds. PostgreSQL logged no lock waits at the one-millisecond setting. The committee reader returned 99 exact facts and locators in 20.218 seconds after withdrawal. After release it returned the original 100 facts in 18.792 seconds and opened the restored filing at its original locator.

The overlapping compiler finished in 702.883 seconds. The new receipt reflected its older snapshot. The reader rejected it and served all 100 released facts and filing pointers in 14.217 seconds after the build. Sampled use of the shared local volume increased by 10,444,800,000 bytes at peak, with 14,704,640,000 bytes free at its lowest sample.

The restore reached its local free-space guard before compilation. After checking the released 100 facts, the restore removed the rejected synthetic files and retried with 19,374,080,000 bytes free. The released build finished in 667.970 seconds with a 3,345,149,952-byte SQLite index and 7,577,600,000 additional bytes used at peak.

The concurrent review left one extra accepted review event on an existing assertion. The corpus check verified one million distinct assertions and transfers and 1,000,001 accepted reviews before repeating the published benchmark. The homepage opened in 0.114 seconds with five exact counts and four ranked filings. The committee, formation and chain profiles matched all 105 pointers in 0.950, 0.860 and 1.127 seconds. The two ledger pages matched all 5,000 pointers. A separate trace verified use of the compiled overview and receipt inputs. It measured a cold committee profile at 2.119 seconds.

#### Live peer comparisons and event reads

The event profile and filing queries use the bounded reader plan with separate prepared statement names. The synthetic comparison now passes current assertions and transfers into the existing peer calculation without storing the intermediate rows. It still materializes the review population. In the paired control the original and revised live comparisons returned identical ordered rows and citation arrays through withdrawal and release.

Two simultaneous million-transfer comparisons took 4.679 and 4.680 seconds with the original query. The revised plan took 3.471 and 3.473 seconds and returned the same values, distributions and filing pointers.

| Million-transfer profile during rebuild | Entry link | Canonical link | Exact transfer facts |
| --- | ---: | ---: | ---: |
| Committee during withdrawal | 18.346 s | | 99 |
| Committee after release | 16.387 s | 14.680 s | 100 |
| Formation profile after release | 13.863 s | 14.483 s | 2 |
| Chain profile after release | 15.120 s | 14.422 s | 3 |

The entry requests measured the normal redirect where required. The canonical links came from the registered shared view. They opened without a redirect. Each canonical request met the 15-second target on its own. Two canonical requests in parallel took 17.150 and 16.458 seconds and matched all 102 amounts and filing pointers. The withdrawal and release took 2.5 and 2.6 milliseconds from statement through commit. PostgreSQL logged no waits at the one-millisecond reporting threshold.

The live homepage opened in 3.281 seconds during the same rebuild. All five pattern counts and four ranked payment citations matched. Each ranked citation opened at its original filing locator.

The compiler finished in 720.612 seconds. Its snapshot preceded release. The reader rejected the stale receipt and returned all 100 released facts and filing pointers in 13.189 seconds. The shared volume used 10,076,160,000 additional bytes at its one-second peak sample and had 20,070,400,000 bytes free at its lowest sample.

The released edition rebuilt in 656.851 seconds and retained a 3,345,149,952-byte index. Its homepage returned five exact counts and four ranked filings in 0.114 seconds. Both ledger pages matched their 2,500 filing pointers. The three warmed profiles matched all 105 original pointers in 0.845–1.113 seconds. A separate traced run confirmed use of the compiled overview and receipt inputs. The cold committee request took 2.280 seconds. The restore used 8,355,840,000 additional bytes at peak and had 11,796,480,000 bytes free at the lowest sample.

In a separate simultaneous trial, the complete profile responses took 16.322 and 16.972 seconds. Transfer amounts and filing evidence matched. Parsing the relevant response sections took 0.001 and 0.004 seconds. The live diagram calculation took 2.818–2.826 seconds in a traced concurrent trial. The [next comparison checkpoint](../implementation-plan.md#organization-profiles-from-published-pattern-ledgers) records the shared transfer population probe and the checks needed before adopting it.

#### Shared live profile transfer population

The live profile admits transfers once per reader snapshot. The peer comparison uses documented transfers. The diagram uses all admitted transfers in the selected original currencies and keeps undisclosed amounts in the completeness check.

The production paired profiles matched the published peer ranges and followed the same payment to its original locator before withdrawal and after release. During withdrawal the payment link was absent. The live presentation retained compact quartiles, and the published presentation retained their stored decimal scale. A disposable reader control forced PostgreSQL state `57014` in the shared calculation and verified the same separate comparison and diagram through the fallback. The official reader returned empty synthetic results in the native contract check.

| Million-transfer profile | Entry link | Canonical link | Exact transfer facts |
| --- | ---: | ---: | ---: |
| Committee before rebuild | 13.346 s | | 100 |
| Committee during withdrawal | 16.092 s | | 99 |
| Committee after release | 14.450 s | 12.709 s | 100 |
| Formation profile after release | 12.075 s | 12.398 s | 2 |
| Chain profile after release | 12.926 s | 12.435 s | 3 |

The first pair of parallel canonical requests took 14.243 and 14.984 seconds. The second took 15.076 and 15.537 seconds. The parallel entry links took 15.392 and 15.535 seconds. Each pair matched all 102 transfer facts and filing pointers. The shared statement took 4.099 and 4.125 seconds in the parallel entry trial. Client parsing added 0.001–0.006 seconds in the second canonical trial. The 15-second limit still applies to the complete response. Withdrawal and release took 2.7 and 2.6 milliseconds from statement through commit.

The live homepage returned five exact counts and four ranked filing locators in 3.541 seconds during the rebuild. The bounded official production check retained all 29 public-sample transfers under its dedicated local login and followed its filing links. The ordinary public role excludes those local-only records.

PostgreSQL logged no waits at the one-millisecond threshold for either writer. The overlapping compiler finished in 709.369 seconds. The reader rejected the older receipt and returned all 100 released facts and filing pointers in 12.121 seconds. The shared volume used 11,182,080,000 additional bytes at the one-second peak sample and had 25,804,800,000 bytes free at its lowest sample.

The released compiler completed in 682.916 seconds and retained a 3,345,149,952-byte SQLite index. The homepage returned the five exact counts and four ranked filings in 0.118 seconds. Both ledger pages matched their 2,500 filing pointers. The warmed profiles matched all 105 filing pointers in 0.862–1.149 seconds. The separate cold committee request used the compiled overview and trace and took 2.163 seconds. The restore used 9,543,680,000 additional bytes at peak, with a sampled minimum of 15,400,960,000 bytes free.

#### Focus-code lookup on synthetic profiles

The code lookup skips entry into the published attribute view when there are no candidate registration records in the synthetic dataset. A candidate still needs current documented status and reader admission to supply a code. Comparisons with missing codes retain their unknown state.

The guarded routine matched all 55 comparison rows on the million-transfer fixture. It took 0.0375–0.0390 seconds, compared with 0.5348–0.5560 seconds for the original query in that run. The fixture has no filed focus codes. On the small coded fixture, the guarded routine took 0.1184–0.1336 seconds against 0.1119–0.1130 seconds while retaining the code pointers and rates through source withdrawal and release.

The built app returned the 10.0 percent edition-wide rate and 20.0 percent one-day rate on the coded fixture. It kept the separate geographic threshold and verified the full published denominator above the 64-transfer reuse limit. The profile opened the original code locator, omitted the citation when withdrawn, and followed it again after release.

| Million-transfer profile | Entry link | Canonical link | Exact transfer facts |
| --- | ---: | ---: | ---: |
| Committee before rebuild | 13.145 s | | 100 |
| Committee during withdrawal | 15.914 s | | 99 |
| Committee after release | 14.566 s | 12.468 s | 100 |
| Formation profile after release | 11.610 s | 11.949 s | 2 |
| Chain profile after release | 12.512 s | 12.416 s | 3 |

The simultaneous entry links took 14.636 and 14.834 seconds. The first canonical trial took 14.215 and 14.730 seconds. The second took 14.733 and 15.415 seconds. All three pairs retained the exact amounts and 102 filing pointers. Parsing the second pair took 0.001–0.005 seconds after the responses completed. The focus-code statement took 0.079–0.084 seconds on the three committee requests through withdrawal and release. The live homepage returned five exact counts and four ranked filing locators in 3.487 seconds during the rebuild.

Withdrawal and release took 5.7 and 2.5 milliseconds from statement through commit. PostgreSQL logged no waits at the one-millisecond threshold. The compiler finished in 711.515 seconds. The shared volume used 10,117,120,000 additional bytes at the one-second peak sample and had 12,124,160,000 bytes free at its lowest sample. The reader rejected the withdrawal-era receipt and returned all 100 released facts and filing pointers in 11.716 seconds.

The restore removed a superseded synthetic edition to meet its starting disk requirement. The released build finished in 662.984 seconds with a 3,345,149,952-byte SQLite index. At peak it used 10,076,160,000 additional bytes, with a sampled minimum of 12,124,160,000 bytes free. The homepage matched five counts and four filing locators in 0.123 seconds. The 5,000 ledger pointers and all 105 profile pointers matched. Warmed profiles took 0.525–0.754 seconds. The cold committee request used the compiled overview and receipt records and opened in 1.767 seconds.

#### Shared profile attributes and filing clocks

The live profile selects the organization's admitted identities and their filing IDs before reading attributes. It uses the same published attribute projection for display rows and documented dated inputs. Tied rows continue through the existing reader. Chosen-day and current facts retain the source's original locator and filing and site clocks.

| Million-transfer profile | Entry link | Canonical link | Exact transfer facts |
| --- | ---: | ---: | ---: |
| Committee before rebuild | 12.149 s | | 100 |
| Committee during withdrawal | 14.455 s | | 99 |
| Committee after release | 13.147 s | 10.971 s | 100 |
| Formation profile after release | 10.573 s | 10.884 s | 2 |
| Chain profile after release | 11.273 s | 11.220 s | 3 |

The concurrent entry links took 13.431 and 13.595 seconds. Two trials with simultaneous canonical requests took 12.849 and 13.533 seconds, then 13.227 and 13.978 seconds. Every pair matched all 102 facts and filing pointers. The live homepage took 3.465 seconds during the rebuild and retained all five counts and four ranked filing locators.

An independent comparison with the existing dated reader verified all 11 rendered attribute values, source pointers, original filing locators and the available filing timestamps while the compiler was active. Withdrawal and release took 2.5 and 2.6 milliseconds from statement through commit. PostgreSQL logged no waits at the one-millisecond threshold. The overlapping build finished in 701.919 seconds. The volume used 10,199,040,000 additional bytes at its one-second peak sample and had 11,878,400,000 bytes free at its lowest sample. The reader rejected the old receipt and returned all 100 released facts and their filing pointers in 10.573 seconds.

After removing a superseded synthetic edition for disk headroom, the released build finished in 650.860 seconds and retained a 3,345,149,952-byte SQLite index. The restore used 9,994,240,000 additional bytes at peak, with 11,960,320,000 bytes free at its minimum. The homepage returned all five counts and four ranked filing locators in 0.122 seconds. Both ledger pages retained their 2,500 pointers, and all three profiles retained their 105 pointers in 0.521–0.762 seconds after warmup. The cold committee request opened in 1.759 seconds with the compiled overview and receipt records.

#### Compiled profile beneficiary statements

The paired production fixture supplies 12 reviewed statements from one fictional filing, including one that names the same organization at both endpoints. The first profile rendered 12 locators and the counterpart rendered 11. Both kept the reader's filing order and linked to the original entries. The comparison before the filing marked it as future-dated, and the later comparison showed an age of 10 days. Both dates agreed between the compiled and live readers. The test withdrew and released the filing through an invalidated receipt, then verified that a filing with display rights and export disabled remained visible through the live reader and was absent from the active compiled profile.

The million-transfer fixture has no reviewed beneficiary statements. The bulk projection took 0.042 seconds and produced no rows. The three live profile requests omitted the beneficiary section and took 13.164, 13.712 and 14.359 seconds. Their beneficiary reads took 0.042, 0.047 and 0.046 seconds. The edition built in 780.044 seconds. Its three cold profiles took 2.390, 1.881 and 1.938 seconds. They preserved the live page text and citation order and skipped the beneficiary query.

The first published profile missed the two-second goal. Three repeats on fresh reader processes took 2.644–2.833 seconds. The edition lookup used 1.391–1.405 seconds and the live subscription eligibility query used 0.550–0.576 seconds. An alternating control used the same published edition and restored the prior beneficiary read in two processes. Those requests took 2.209 and 1.947 seconds. The two intervening requests with compiled beneficiaries took 2.304 and 1.952 seconds. The control executed the beneficiary statement in 0.063 and 0.047 seconds, and all four responses matched. The cold profile budget remains open.

A current-receipt control matched the 20,002 compiled organization identities and their raw names against the same-snapshot live subscription population. This establishes the candidate source for a compiled subscription lookup on the synthetic edition. The paired rights and expired-receipt paths still need their own test before changing the lookup.

#### Compiled profile subscription eligibility

Current compiled organization overviews supply the identity already approved for the synthetic watch edition. The profile keeps the same named subscription and URL. In the paired production run a stale receipt still let an eligible profile offer the link through the live reader. Disabling export removed the link and the rebuilt feed returned HTTP 404. A withheld organization returned HTTP 404 even while its old overview remained on disk. Release restored the live link. Source filing assignments keep the existing query.

The mixed million-transfer edition published in 763.627 seconds. The merged baseline and subscription change used that one receipt in eight fresh production reader processes. Every profile kept the same text, ordered citations, edition and feed destination.

| Cold profile | Live subscription lookup | Compiled subscription |
| --- | ---: | ---: |
| Committee | 4.453 and 4.550 s | 3.362 and 3.372 s |
| Formation | 4.426 s | 2.690 s |
| Chain | 2.106 s | 1.500 s |

The live subscription statement took 0.482–1.046 seconds and did not run in the compiled requests. The cold edition statement still took 1.089–2.303 seconds on those requests. The committee and formation profiles exceeded the two-second goal.

#### Published edition guard probe

On the same million-transfer receipt, the snapshot guard ran in 0.0003–0.0011 seconds and the canonical version lookup took 1.050–1.377 seconds in a direct reader transaction. Before withdrawal, both recognized the compiled edition. A reader that held its earlier snapshot kept that result after the write. New readers rejected the receipt and obtained the changed canonical version after withdrawal and release. The catalog dependency walk found 31 core tables reachable through the edition views, all with the publication invalidation trigger. The initial probe left the function bodies and date-sensitive inputs for the next checkpoint.

#### Cold synthetic edition from the publication receipt

The catalog audit included `api.permitted_entity_redirect`, which is reached through the body of `api.read_entity_redirects()`. Its underlying inputs were already among the 31 core tables, and each table had an enabled `watch.mark_change` statement trigger for insert, update, delete and truncate. The digest includes policy and registry entries. In one repeatable-read transaction on the million-transfer fixture, changing the documentation day, date style and floating-point output precision preserved the digest. Changing the database time zone from America/Chicago to Asia/Tokyo changed it because the disclosure digest serializes filing timestamps. The compiler records the time zone and the reader checks it before reusing the edition.

The synthetic reader admits the compiler revision and receipt within its repeatable-read snapshot. It uses the canonical calculation for a missing, damaged, incompatible or stale receipt. The public reader continues to use the canonical calculation. Receipt snapshot text is checked before it reaches the PostgreSQL cast. The feed's existing unavailable response still applies when the receipt cannot be admitted.

The production suppression flow retained its original edition and evidence in a pinned reader after publication advanced. A fresh reader used the new edition and withheld the withdrawn claim. The scoped feed cash comparisons retained their exact rows and filing citations. The direct read controls counted zero canonical evaluations with a matching receipt and one shared evaluation per pair with no eligible receipt. A late-committing writer, a new age policy and a metric registry change each invalidated the previous receipt. The public methodology returned the canonical public edition and the public reader withheld the synthetic profile.

The disposable one-million-transfer fixture published in 908.444 seconds. The merged #66 production build and the receipt reader alternated fresh Node 24.23.0 processes on the same PostgreSQL 16.16 edition. Each request started at the ordinary organization URL with the same selected day. All eight requests matched page text, ordered filing citations, edition and subscription destination.

| Cold profile | Canonical edition lookup | Current receipt |
| --- | ---: | ---: |
| Committee | 1.786 and 1.963 s | 0.534 and 0.570 s |
| Formation | 1.900 s | 0.765 s |
| Chain | 2.293 s | 0.644 s |

The baseline ran one canonical edition query per fresh reader in 1.127–1.541 seconds. The receipt reader skipped that query in all four requests and met the two-second target. The baseline committee was faster than in the earlier subscription comparison on a different build run. The cause of the baseline difference was not isolated. These timings compare only the alternating readers on this edition and do not measure cold reads during compilation or without a current receipt.

#### Live evidence from a selected claim

On the retained million-transfer fixture without a current receipt, the merged production evidence page returned HTTP 500 in 7.031 seconds. The trace attributed the five-second deadline to `claim_evidence`. Its documentation view expanded the admitted relationship and source populations before selecting the claim.

Selecting the admitted filing evidence for the claim before aggregating dates brought that statement under deadline. The built route then exposed a separate timeout in the citation list. The source-first filing evidence view needed the reader's named plan in this case. On the same fixture the unnamed citation query reached the five-second deadline and the named plan returned the expected filing in 0.485 seconds. The named plan used the established reader settings for parameterized claims.

The first production candidate opened evidence in 6.034 and 6.044 seconds and followed the original cited locator, but another cold clone still cancelled `claim_evidence`. The final query selects the claim first, loads its participants together, bounds the transfer lookup to the claim and reuses the admitted basis filing. A paired cold-clone plan reduced shared block reads from 578,039 to 419,681 and execution from 2.897 to 2.005 seconds.

Two fresh production readers on separate million-transfer clones opened evidence in 5.159 seconds each. Withdrawal returned the public notice in 1.621 and 1.622 seconds and rejected the superseded edition. Release opened the evidence in 4.787 and 4.756 seconds. Both restored citations opened the exact original filing locator under the new edition. The separate 1,000-transfer CI profile has a two-second evidence budget.

The disposable production demo matched the original documentation and citation rows, including an explicitly challenged claim. The snapshot reader held the original evidence through a separate withdrawal. The fresh page and export withheld it, and release restored the original links. The ordinary public reader excluded the synthetic evidence.

The next register probe separated candidate selection, structured edge rows and cited filings. With nested loops disabled and join order fixed, the probe returned the 25 supplied edges in 4.248 seconds and their filings in 1.403 seconds. Candidate selection still reached the deadline. A temporary candidate-first view in a disposable clone also reached it. The evidence fix leaves the wider register selection as a separate checkpoint.

#### Cold homepage and formation ledger during publication

Build the application, prepare a disposable fixture with `.local/python/bin/python -m scripts.volume prepare --homepage-mixed`, and run `.local/python/bin/python -m scripts.volume_homepage_overlap`. Use the same cluster settings for both commands. The benchmark starts a fresh production reader for each concurrent pair. It requires both responses to finish while the compiler's comparison is active. It checks five counts, four ranked payment links, both formation locators and the coded filing line through withdrawal, release and restored publication. The withdrawal build stops after collecting the overlap evidence. The release build publishes the current edition. The disposable database retains its review history until `scripts.volume cleanup`.

The first run on merged `main` reproduced the failure. The withdrawn homepage took 13.933 seconds and omitted both the counts and ranked payments. The formation ledger took 9.172 seconds and still showed its registration citation. A traced run returned all five counts and four ranked payments in both states. It took 11.215 seconds for the withdrawn homepage and 8.995 seconds for the released homepage. During those requests, the rank statements took 3.742 and 3.158 seconds. The count statements took 3.323 and 2.653 seconds. The first failure remains unexplained at the individual statement level because that run had no statement trace.

On one released database snapshot, selecting endpoints and filing IDs before opening the funding projections matched all ranked pairs and detail rows. Ranking took 1.910 seconds compared with 2.871 seconds for the original query. A second probe retained the same one-row formation ledger, both filing pointers, scope count and empty continuation. Selecting its already computed evidence in the first query took 1.541 seconds. The two original queries took 3.178 seconds.

The revised production reader finished the withdrawn pair in 12.662 seconds for the homepage and 6.657 for the ledger. The released pair took 8.113 and 4.164 seconds. Both pairs finished during the compiler comparison on fresh reader processes. Each homepage showed all five counts and four ranked payments. Withdrawal changed the multi-step and pass-through counts from one to zero and replaced the withdrawn ranking witness. Both returned after release. Both ledgers kept the formation registration and spending locators. Site conditions varied across runs, so the direct query probes provide the timing comparison.

An earlier benchmark run reached the withdrawn results in 8.136 and 4.262 seconds, then failed its registration anchor assertion. The source page had the correct anchor and locator. The benchmark had used the internal attribute row ID. It now uses the published attribute ID. The retained fixture held exactly one million transfers and assertions and one additional accepted review event from a prior concurrent-write test.

The funding tree and race context also use the scoped funding query. During the release rebuild, the live tree returned its 20 exact transfer pointers in 13.205 seconds and its linked source opened on the original locator. The live race page took 10.830 seconds and retained USD 21.25, filing line VOL-01 and its source link. The earlier published-page budgets apply to the compiled paths.

The released build published in 1,034.945 seconds and retained a 3,345,149,952-byte SQLite index. It contained the five expected counts and two complete chains. A cold reader opened the homepage and formation ledger together in 1.749 and 3.447 seconds. Both used the released edition and retained the original locators. The restored homepage met its three-second budget. The rebuild took longer than the preceding 650.860-second release run. This run included the live tree and contest checks on the same database. The cause of the build-time difference remains unconfirmed.

## Synthetic funding tree

On a prepared disposable volume database, run `.local/python/bin/python -m scripts.volume funding-tree`. The check opens the production tree for volume organization 42 under the current synthetic edition. The fixture gives that organization 50 outgoing payments. Its expanded tree exceeds 100 lines, so the expected first page has 20 transfers and a continuation link. The control reads the expected assertion and source IDs directly from the fixture, checks their links on each response, and follows one link to its filing locator after timing the warmup. Each of the next three tree requests has a three-second budget, the same as contest detail.

| Synthetic fixture | Warmup | Three timed requests | Filing verification |
| --- | --- | --- | --- |
| 1,010 transfers across 101 funding filings | 1.911 s | 1.961, 1.094, 1.187 s | All 20 source links matched. The selected filing contained its locator. A deliberately substituted source failed the control. |
| 1,000,000 transfers across 100,000 funding filings | HTTP 500 in 9.508 s | HTTP 500 in 6.041, 6.065, 5.965 s | No tree rendered. Opening the expected filing directly also returned HTTP 500. |

The database log identified `api.funding_tree_level` on all four tree requests and `api.fact_clock` on the direct filing request. Both reached the five-second statement deadline. The tree query materializes the scoped transfer and receipt population before selecting the requested parents. In read-only trials, an outgoing lookup for one parent timed out. Even supplying the 20 expected assertion IDs to `api.funding_tree_basis` timed out with nested loops both enabled and disabled. Changing the filing-clock query from a generic plan to a custom plan also timed out.

That baseline missed the million-transfer budget. The repair must preserve eligibility, complete currency denominators including contributor receipts, filing clocks and source locators. Exercise both the tree and its linked filing on a current edition and after withdrawal. The benchmark uses the ordinary reader and leaves incremental F2 at its existing gate.

The repair publishes unfiltered tree rows under the same synthetic edition receipt used by the feeds. PostgreSQL computes the amounts and percentages. The index retains the exact strings. A missing distributable transfer or contributor receipt disqualifies the whole tree. A filing gets indexed clocks only if every published fact matches an eligible entry. Additional citations on a filing retain the live evidence query. Filter selections with geographic records also use the live query.

On the paired fixture the published and live pages matched in tree lines, amounts, percentages, dates and links. The three warm requests on the 1,010-transfer control took 0.602, 0.584 and 1.098 seconds. The staged repair requires a million-transfer run, a rejected old edition, and a replacement page linked to the correct filing. The run reports availability between withdrawal and republication separately.

With the complete identifier lookup, the cold page took 4.757 seconds and the three timed pages took 2.515, 2.062 and 2.546 seconds. All 20 links matched and the selected filing showed the correct locator. The initial edition took 495.077 seconds to build and its SQLite index occupied 2,335,735,808 bytes. After withdrawing the first claim, the old shared URL refused to show the tree. Before republication the fresh tree and surviving filing returned HTTP 500 in 6.370 and 12.858 seconds respectively.

Republication after withdrawal took 401.186 seconds. The replacement page opened in 2.187 seconds. All 20 replacement links agreed with the independent assertion-to-source mapping, the withdrawn claim was absent, and the selected filing contained its expected locator. Across the two editions, the 40 sampled amounts and 80 incoming and outgoing shares matched independent sums from the fixture's original transfers, rounded to four decimal places. The benchmark restores the synthetic claim after the check.

PR #25 met the three-second target for the current synthetic edition. During that trial the database canceled live filter-options and filing-clock queries at the five-second statement deadline.

### Live reads during republication

The current reader selects tree lines by admitted assertion ID before loading their shares. It applies claim-family withdrawals before selecting the page and calculates the displayed shares using all admitted receipts and spending in the currency. Filing reads constrain clocks and supplemental citations by the original source. The official category list retains its population query.

| Million-transfer request after withdrawal | Before rebuild | During rebuild | After republication |
| --- | ---: | ---: | ---: |
| Current funding tree | 6.189 s | 7.014 s | 2.106 s |
| Linked surviving filing | 7.295 s | 7.993 s | Locator verified |

The rebuild took 291.863 seconds. The previous shared edition was refused. The live page and replacement edition returned all 20 expected citation links. An independent sum of the fixture transfers matched all 20 amounts and 40 four-decimal shares displayed during the rebuild. The final withdrawal run started the production server before compiling a replacement edition. The preceding published-edition control measured 1.972, 1.961 and 2.100 seconds after warmup. The live requests exceeded the three-second published-edition target and completed within the HTTP check's 15-second deadline.
