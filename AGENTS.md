# Ends & Means

Build an independent discovery-first public research instrument. Read [the permanent specification](docs/spec.md), especially §§6, 16, 20, 29–34 and 40–41. All nineteen §6 principles apply. Update [the plan](docs/implementation-plan.md) and README when a checkpoint changes.

* Select sources by record type, jurisdiction and period. Use the same transparent metrics for every subject, including the platform. Never infer intent, coordination, identity or wrongdoing from proximity, a common donor or a location. Basic public access stays free.
* Separate original records, normalized entities, reviewed assertions, hypotheses, disputes and unknowns. Each published relationship needs a traceable source and locator. Keep amendments and correction history. Restrict private records and review redistribution rights.
* Use decimal arithmetic, explicit boundaries, original currencies, deduplication and partial-total labels. Keep synthetic and public records separate at the query boundary.
* Use versioned SQL migrations for every schema change. Give the web process only reader credentials. Keep write operations in CLI jobs. Bound traversal, paginate results, validate input and escape imported text.
* Run without AI, commercial APIs or a production domain. Preserve portability and the AGPL license. Never buy services or deploy publicly without approval.
* Work on feature branches, preserve the original specification history, and push the branch: the Agent PR workflow opens the pull request as the agent GitHub App, because the maintainer cannot approve a pull request they authored ([decision](docs/decisions/2026-12-05-agent-pr-identity.md)). Do not open it with your own credentials. Test the actual data and HTTP paths. Keep documentation specific about coverage, verified results and gaps. See README for commands.

For any UI change, start with [UI ownership](docs/ui-governance.md). Reuse registered components and templates. Give each control a descriptive stable pointer and bind presentation to a named slot. Run `make test-ui`; the same gate runs in CI through `make test`.

Routes load registered queries and compose registered components. Keep route-local markup, styling, copy and SQL out of route modules. Give each UI string, appearance slot, query and citation a descriptive registry pointer. Keep the registry checker free of component-specific exemptions. Use ESLint for syntax and imports. Exercise both viewport sizes and both reader modes through the production build when changing a user-facing path.
