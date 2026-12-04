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

All 16 requests returned HTTP 500. PostgreSQL reported statement cancellations at the configured timeout. The measurements include other request work and cannot attribute the extra elapsed time to individual queries. The command exited 1 and removed its disposable database. Successful latency at this scale remains unknown. The [cost estimate](cost-estimate.md) uses this fixture’s storage. Larger real imports still require an approved performance approach and a passing representative run.
