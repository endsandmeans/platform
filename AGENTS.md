# Ends & Means

Build an independent discovery-first public research instrument. Read [the permanent specification](docs/spec.md), especially §§6, 16, 20, 29–34 and 40–41. All nineteen §6 principles apply. Update [the plan](docs/implementation-plan.md) and README when a checkpoint changes.

* Select sources by record type, jurisdiction and period. Use the same transparent metrics for every subject, including the platform. Never infer intent, coordination, identity or wrongdoing from proximity, a common donor or a location. Basic public access stays free.
* Separate original records, normalized entities, reviewed assertions, hypotheses, disputes and unknowns. Each published relationship needs a traceable source and locator. Keep amendments and correction history. Restrict private records and review redistribution rights.
* Use decimal arithmetic, explicit boundaries, original currencies, deduplication and partial-total labels. Keep synthetic and public records separate at the query boundary.
* Use versioned SQL migrations for every schema change. Give the web process only reader credentials. Keep write operations in CLI jobs. Bound traversal, paginate results, validate input and escape imported text.
* Run without AI, commercial APIs or a production domain. Preserve portability and the AGPL license. Never buy services or deploy publicly without approval.
* Work on feature branches, preserve the original specification history, and open a PR. Test the actual data and HTTP paths. Keep documentation specific about coverage, verified results and gaps. See README for commands.

For any UI change, start with [UI ownership](docs/ui-governance.md). Reuse registered components and templates. Give each control a descriptive stable pointer and bind presentation to a named slot. Run `make test-ui`; the same gate runs in CI through `make test`.

Routes load registered queries and compose registered components. Keep route-local markup, styling, copy and SQL out of route modules. Give each UI string, appearance slot, query and citation a descriptive registry pointer. Keep the registry checker free of component-specific exemptions. Use ESLint for syntax and imports. Exercise both viewport sizes and both reader modes through the production build when changing a user-facing path.

Read the [roadmap trigger table](ROADMAP.md#deferred-items-and-triggers) at the start of each session. Report triggers that have fired or are close. Read the permanent [addenda](docs/addenda/) and resume at the first unfinished item in the plan. Follow the trigger order, report a gate before crossing it and obtain the required decision. Ingest only sources with an approved, current [terms record](docs/data-sources.md). A development approval never supplies legal or launch approval. Use synthetic fixtures until reviews permit real records. Keep this file below 32 KiB.
