# Performance and data integrity audit

Baseline `660807e` includes PR #67. The audit used the production build with Node 24.23.0, an authored demo on disposable PostgreSQL 16.16, and read-only plans on the retained synthetic volume fixture. The production measurement counted all statements issued by the PostgreSQL reader, including transaction and redirect overhead.

| Finding | Severity | Evidence and disposition |
| --- | --- | --- |
| Network branches admit the next branch from the previous results. | Low | [Branch expansion](../../apps/web/lib/networkBranches.ts#L105) bounds four branches, three pages and 50 displayed edges. Preserve sequential admission and record the lint exception. |
| Funding tree waits per level and per displayed page. | Medium | [Live tree](../../apps/web/lib/queries/getFundingTree.ts#L81) bounds depth and displayed lines. The next frontier requires the preceding level. The root retry and paged amount calculation keep the same denomination and share. Preserve those reads and record the lint exceptions. Batch the displayed pages only after proving citation and share parity. |
| Pattern evidence waits per batch. | Medium | [Pattern reader](../../apps/web/lib/queries/getMechanismLabels.ts#L37) sends 25 target IDs per call. Keep the bounded serial reads in the shared snapshot. Record the lint exception. A future set-based reader must retain the full-scope count and exact filing pointers. |
| Participant ingestion makes multiple database calls per submitted line. | Medium | [Synthetic intake](../../ingestion/filing_participants.py#L90) checks cited input, rejects conflicting replays and stamps newly admitted lines. The CLI bounds input bytes. Preserve this path in the Python lint allowlist until a set-based replacement proves the role and rollback behavior. |
| Terms mirroring executes per local policy file. | Low | [Terms mirror](../../ingestion/source_terms.py#L105) upserts through the governed policy loader. The finite policy set bounds the loop. Record the Python lint exception. |
| Some binding lists and document queries inherit caller or source bounds. | Low | [Search](../../apps/web/lib/queries/searchRecords.ts#L25) uses cursor pages of 60. [Network](../../apps/web/lib/queries/getNetworkRelationships.ts#L11) limits each hop to eight and the result to 50. [Filing citation inputs](../../apps/web/app/source/%5Bid%5D/page.tsx#L70) accept up to 60 IDs. [Objective reads](../../apps/web/lib/queries/getStatedObjectives.ts#L16) and unpaginated filing and source history need explicit bounds or pagination with completeness controls. |
| Filing-to-organization lookup lacks a source-first index. | Medium | [Association key](../../migrations/005_imports.sql#L7) is entity-first. The [filing association projection](../../migrations/044_resolved_entity_projections.sql#L105) exposes both directions. The demo chose a sequential scan. The volume probe found one link and read 167 blocks while filtering 20,001 rows in 1.812 ms. Add a source-first index and compare the result and plan. |
| Other index candidates need workload evidence. | Low | Demo plans for [relationship endpoints](../../migrations/001_foundation.sql#L79) and [amendment lookup](../../migrations/001_foundation.sql#L49) used sequential scans on small tables with existing keys. Filing evidence took 54.666 ms on the demo and scanned multiple admission projections. Visible-entity search took 1.591 ms. Catalog candidates include policy, registry, participant organization, geographic parent and entity-match review columns. Keep additional indexes deferred pending workload evidence. Review order already uses partial indexes in [migration 038](../../migrations/038_claim_review_history.sql#L33). |
| Natural keys are enforced on the three exercised ingestion paths. | Low | The [foundation keys](../../migrations/001_foundation.sql#L33), [connector receipt](../../migrations/010_connector_verification.sql#L3) and [participant line key](../../migrations/067_private_filing_participants.sql#L3) protect stored identities and versions. The [FEC connector](../../ingestion/fec_transfers.py#L475) serializes releases and skips known receipts. [Its source insert](../../ingestion/fec_transfer_import.sql#L6) checks for the same ID under that lock. Make ID conflict handling explicit and retain errors for other collisions. |
| Amendment and replay coverage did not compare all touched rows. | Medium | [FEC](../../tests/test_fec_transfers.py#L161) covers withdrawal, replay of an old release and a corrected successor. [Registration](../../tests/test_data.py#L387) retains prior versions. [Participants](../../tests/test_filing_participants.py#L102) excludes the earlier filing from current counts. Compare all touched tables around replays and assert exact current totals with retained history. |
| Similar names can refer to distinct organizations. | Low | [Resolution tests](../../tests/test_resolution.py#L53) require uniquely cited identifiers and preserve split history. [Negative controls](../../tests/test_resolution.py#L85) keep similar names with distinct identifiers separate. Preserve those rules and require reviewed evidence for ambiguous cases. |

The audited route modules use grouped reads outside loops. The branch expansion call is in the reachable helper. The registry excludes SQL from route modules. The reader has a five-second deadline in [the PostgreSQL client](../../apps/web/lib/queries/client.ts#L6).

| Demo route | Original #68 baseline statements | Original budget |
| --- | ---: | ---: |
| Homepage | 45, 42 | 48 |
| Organization profile | 84, 84 | 88 |
| Search | 48, 44 | 52 |
| Network | 52, 52 | 56 |
| Evidence | 40, 40 | 44 |

PR #67's controlled million-transfer published-profile result was 0.534–0.765 seconds. That compared cold profile readers on a current edition. The new gates cover statement counts, ingestion replays and smaller fixture route timing across normal changes.

## Verified changes

The [statement-count check](../../tests/query_budget.py) reproduced all five demo counts through the built reader. The ESLint rule applies to the app and library. The [ESLint suppressions](../../eslint-suppressions.json) disable only the five audited occurrences by file and rule. Inline overrides remain disabled for the site governance rules. The Python check records the two audited ingestion scopes and detects additional direct database calls in a loop.

The replay checks compare counts and ordered row digests for all core tables and exact visible transfer totals for both reader scopes. The FEC correction retained two raw versions totaling USD 200.85. The current transfer and edge projections each returned one line totaling USD 100.43. That correction also passed replay.

Migration 115 adds the source-first index. In the disposable volume clone the lookup returned the same organization before and after migration. It moved from a sequential scan over 167 cached blocks at 1.443 ms to an index-only scan over three blocks at 0.009 ms. This isolates the lookup and does not estimate the speed of a whole filing page.

The 50,000- and 10,000-transfer trials returned HTTP 500 on live research-register, search, depth-two network and evidence requests. The reader reported PostgreSQL state `57014`. A 10,000-transfer control without migration 115's index reproduced all four. Tracing assigned the cancellations to `getRelationshipRegister`, `searchRecords`, `bounded_network_relationships` and `claim_evidence`. The 2,500-transfer trial still timed out in the research register and search. Its network and evidence requests returned and exceeded their two-second targets. The 10,000- and 2,500-transfer funding trees each returned HTTP 500 for a linked filing. The failing filing statement remains to be isolated. PR #69 addressed the selected evidence page and its cited filing. Register, search, depth-two network and the broader filing paths remain follow-ups.

The CI profile uses 100 organizations and 1,000 transfers. It concentrates transfers at one anchor to exercise funding-tree pagination and open the original filing. The first hosted Ubuntu run passed the functional and statement-count checks. Its 28 timed requests returned their expected results and the filing locator opened. Four routes exceeded the ceilings derived from the native database, so the timing gate failed. The same seven checks use the hosted measurements below. Every first request and repeat must fit its route's budget and return the expected result. PostgreSQL's five-second deadline still applies to each statement, and the million-transfer benchmark keeps its own budgets. [First hosted run](https://github.com/endsandmeans/platform/actions/runs/47976954236).

| CI route | Hosted maximum, seconds | Budget, seconds |
| --- | ---: | ---: |
| Homepage | 1.292 | 3 |
| Research register | 5.962 | 8 |
| Organization profile | 2.197 | 3 |
| Funding tree | 1.765 | 3 |
| Search | 6.182 | 8 |
| Depth-two network | 3.476 | 4.5 |
| Evidence | 0.952 | 2 |

The hosted timing target took 83 seconds including setup and cleanup. The complete job reached its timing verdict after 28 minutes and 29 seconds on the 35-minute runner. The four revised ceilings have 29–37% headroom above their observed maxima. Both the calibrated pull-request run and the combined merge `63a1d8c` passed. The combined run used about 91 seconds for the two performance checks and completed in under 25 minutes. Its evidence page used 42 statements per request against the budget of 44. Search was the slowest small-profile request at 5.035 seconds against its eight-second budget. [Calibrated run](https://github.com/endsandmeans/platform/actions/runs/47981021712), [combined main run](https://github.com/endsandmeans/platform/actions/runs/47992113137).

The standalone volume run took 40.95 seconds. The complete native `make test` passed with the new performance gate in 571.50 seconds. It ran 102 Python tests, 27 UI tests, 236 browser cases and the production HTTP workflows. The seven volume routes reached a maximum of 2.468 seconds in that run. The browser runner reported its existing `NO_COLOR` and `FORCE_COLOR` conflict in console formatting.

## Selected evidence and remaining live paths

`claim_evidence` joined a documentation view that materialized the admitted relationship and source populations before selecting the claim. A read-only probe selected the claim's admitted filing evidence before aggregating documentation dates. Both queries returned the same complete demo rows with supporting sources, a challenge and two reading days. Withdrawal removed the claim, release restored it and the public reader received no synthetic row. On the million-transfer fixture the original reached the five-second statement deadline and then reached a separate 30-second diagnostic deadline. The full-size original row remains unavailable for direct comparison. The repaired production evidence page opened in 5.159 seconds on two cold million-transfer clones. The exact amount, endpoints and citation matched the authored record through withdrawal and release. [Production evidence and filing verification](volume-test.md#live-evidence-from-a-selected-claim).

A separate register probe batched the filing dates and edge rows for the first 25 admitted assertions. On the 1,000-transfer fixture it matched the original ordered rows in 0.431–0.447 seconds against 0.584–0.645 seconds. Both versions timed out on the retained million-transfer fixture. The next larger register probe must isolate candidate selection and entity admission as well as citation assembly.

The earlier `660807e` main run returned HTTP 500 when opening a beneficiary filing in the paired fixture. Its synthetic server recorded PostgreSQL state `57014`. The failed step retained no statement name. The combined main run passed that flow. Treat it as a separate filing latency finding and capture the statement label if it recurs. [Paired-filing failure](https://github.com/endsandmeans/platform/actions/runs/47973364569).

The older local preview seed retains five registration attributes that differ from the [current authored fixture](../../tests/fixtures/organization_registration.sql#L22) at the same source version and locators. The database rejected replay of those changed values. Use a fresh disposable database for verification and retain the preview's earlier filing history. [Fixture upgrade boundary](../implementation-plan.md#descriptive-names-in-the-demonstration-dataset).

## Publication version race

Medium severity. The merge of PR #69 returned the expected edition twice but executed two canonical calculations where the test required one. Two calls in the same reader transaction could both begin [edition validation](../../apps/web/lib/queries/getPublishedDataVersion.ts#L34) before either reached the cross-snapshot calculation cache. If a validation finished after the other calculation settled, it missed that cache. The combined main run passed the same test. A local control consistently counted two stamp reads around the real missing-receipt fallback before the fix. [Failed merge run](https://github.com/endsandmeans/platform/actions/runs/47992064412).

The [reader snapshot](../../apps/web/lib/queries/client.ts#L78) now owns a single promise for the edition lookup, including receipt validation and any canonical fallback. The [regression check](../../tests/publication-snapshot.mjs#L21) requires one stamp read as well as the exact edition and expected fallback count. A fresh transaction still checks its own edition after withdrawal. The existing cross-transaction cache keeps its database, snapshot, day and time-zone boundaries.

The production route check measured fewer statements on all five paths. The revised [statement budgets](../../tests/query_budget.py) retain the initial margins of three to four statements per route.

| Demo route | Measured statements | Budget |
| --- | ---: | ---: |
| Homepage | 41, 38 | 44 |
| Organization profile | 74, 74 | 78 |
| Search | 42, 38 | 46 |
| Network | 47, 47 | 51 |
| Evidence | 39, 39 | 43 |
