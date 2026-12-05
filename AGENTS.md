# Ends & Means

Build an independent discovery-first public research instrument. Read [the permanent specification](docs/spec.md), especially §§6, 16, 20, 29–34 and 40–41. Edit [docs/spec.json](docs/spec.json), never the generated Markdown, and render it with `node scripts/spec.mjs render`. Every site change updates the JSON, at minimum with a `revisions` entry, and `make test-spec` enforces it. A note reference such as “Supplement §4” points to a private companion document; add or update its entry when a rule or feature may need qualified review, and never describe the note's content in public files. All nineteen §6 principles apply. Update [the plan](docs/implementation-plan.md) and README when a checkpoint changes.

* Select sources by record type, jurisdiction and period. Use the same transparent metrics for every subject, including the platform. Never infer intent, coordination, identity or wrongdoing from proximity, a common donor or a location. Basic public access stays free.
* Separate original records, normalized entities, reviewed assertions, hypotheses, disputes and unknowns. Each published relationship needs a traceable source and locator. Keep amendments and correction history. Restrict private records and review redistribution rights.
* Use decimal arithmetic, explicit boundaries, original currencies, deduplication and partial-total labels. Keep synthetic and public records separate at the query boundary.
* Use versioned SQL migrations for every schema change. Give the web process only reader credentials. Keep write operations in CLI jobs. Bound traversal, paginate results, validate input and escape imported text.
* Run without AI, commercial APIs or a production domain. Preserve portability and the AGPL license. Never buy services or deploy publicly without approval.
* Work on feature branches, preserve the original specification history, and open a PR. Test the actual data and HTTP paths. Keep documentation specific about coverage, verified results and gaps. See README for commands.

For any UI change, start with [UI ownership](docs/ui-governance.md). Reuse registered components and templates. Give each control a descriptive stable pointer and bind presentation to a named slot. Run `make test-ui`; the same gate runs in CI through `make test`.

Routes load registered queries and compose registered components. Keep route-local markup, styling, copy and SQL out of route modules. Give each UI string, appearance slot, query and citation a descriptive registry pointer. Keep the registry checker free of component-specific exemptions. Use ESLint for syntax and imports. Exercise both viewport sizes and both reader modes through the production build when changing a user-facing path.

Read the [roadmap trigger table](ROADMAP.md#deferred-items-and-triggers) at the start of each session. Report triggers that have fired or are close. Read the permanent [addenda](docs/addenda/) and resume at the first unfinished item in the plan. Follow the trigger order, report a gate before crossing it and obtain the required decision. A prepared [terms record](docs/data-sources.md) permits bounded local samples from official government publishers. Require founder review for larger imports, other publishers, deployment or export. Observe separate legal and launch gates. Keep this file below 32 KiB.

Use [founder actions](docs/founder-actions.md) for every founder-only action. Record its default and decide-by trigger. Raise decisions only when the next step would cross that trigger. At session start and before new areas, record foreseeable requirements, risks and decisions under “Raised in advance”, each with a trigger and first step.
Networks are anchored sets of documented connections with stated metric, depth, period and scope. Campaigns require an explicit source. Record objectives only as quotations or publisher codes, outcomes only as official dated events, and beneficiaries only as sourced statements. Compute deterministically in ingestion and the application. Follow Addendum 2 §4.4 for prohibited methods and the OCR trigger.

Register each deterministic product method, version and owner in `governance/computation.json`. Run `make test-computation` when changing application or ingestion dependencies or network calls. Learned methods never decide facts, matches, classifications or summaries. Reserve OCR for its founder trigger. Run `make test-licenses` on dependency changes. Inspect bundled code and native libraries as well as package license declarations.

Before committing changes, run `make test-repository-artifacts` on the staged index. Keep original downloads and database dumps in private local storage. Only authored synthetic examples belong in `tests/fixtures/`. CI checks all commits reachable from the checkout, including files removed in a later commit.

Give chosen-day and current disclosures equal weight. Compare like attributes in pairs and prohibit composite scores. Publish private individuals only as counts and amounts linked to filings.

The first user is a member of the general public with no research background. Public-layer copy uses versioned, cited templates and the Addendum 3 §5 wording rules. Never state or score a specific entity’s motive or cause. Compare focus only from publisher-assigned codes through a versioned crosswalk.
