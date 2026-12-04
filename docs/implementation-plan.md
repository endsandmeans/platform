# Working application plan

[Specification §41](spec.md#41-first-implementation-session) now defines one sequence through the interface and ingestion. The deliverable is a locally runnable, evidence-backed research path. Review and merge are separate decisions.

| Checkpoint | Acceptance evidence | Status |
| --- | --- | --- |
| Baseline (§41.1–3) | Inspect upstream, preserve license, compare revised specification byte for byte. | Verified at main 88135a1 (SHA-1, AGPL-3.0). |
| Foundations (§41.4–11) | Install from documented pins, replay SQL on a fresh database, exercise the reader roles, record methodology and fixtures. | Native PostgreSQL 16.16 runs over a private socket; migrations applied and demonstration records loaded. Native 16.16 migration/replay, role isolation, fixture, evidence and accounting tests passed. |
| Discovery (§41.12–15) | Arrive without a query, see ranked database results and their metric, search across record types and change geography, role, category or dates. | Local HTTP checks passed for discovery, multi-type search, category, date and geographic role. |
| Investigation (§41.16–19) | Open a campaign and entity, expand a network, inspect a claim and follow its citation to a versioned source. Show synthetic status at every step. | Synthetic campaign and multi-hop graph checks passed. Public organization, claim and source checks passed. |
| Ingestion (§41.20–21) | Establish FEC and IRS manifests, test idempotence, attempt a bounded, neutrally selected organization-level sample under the source terms. Record provenance and coverage. | Both pinned official archives imported. FEC selected 30 of 20,937 registration rows; IRS selected 30 of 363,100 eligible Form 990 index rows. Duplicate import and source-version checks passed. |
| Verification and review (§41.22–23) | Exercise the user path over local HTTP and PostgreSQL, run applicable §33 regression checks, document gaps, submit a feature-branch PR. | Integrated native build, both reader HTTP paths and secret scan passed. [PR #1](https://github.com/endsandmeans/platform/pull/1) is open for review. [Hosted Compose CI](https://github.com/endsandmeans/platform/actions/runs/47251258376) passed, including the production build and both HTTP research paths. |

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

The §33 data checks cover shared donors (1), external versus gross flows (2), similar names (3), null amounts (4), geographic roles (5), filing history (6), synthetic isolation (7), mandatory citations (8), separate cluster identity (9), restricted projections (10), cycles (11), filters (12), operation without AI (13), reader permissions (14), and duplicate imports (15). Public export endpoints and an automated cluster-discovery algorithm remain future work; their guardrails are tested at the data boundary.

Desktop browser automation was outside the authorized verification scope. Responsive styles, semantic HTML, native forms and accessible graph tables are implemented; visual layout, pointer zoom and screen-reader behavior await interactive review. The pull-request workflow exercised Docker Compose on Ubuntu. Local verification used native PostgreSQL.
