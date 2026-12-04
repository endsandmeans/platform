# Ends & Means

See how influence works. Ends & Means is an open-source research atlas for exploring public records and inspecting the evidence for each connection.

## Run locally

Install Node 24.14.0, npm 11.9.0, Python 3.13.13, Make and Docker Compose v2. From the repository root:

```sh
make setup
make demo
```

Open <http://127.0.0.1:3000>. Select a campaign to see documented membership and original-currency totals, open a connected entity, expand the network to two degrees, then follow an evidence link to its source and version. Every demonstration page is labeled synthetic. Stop the server with Ctrl-C.

To use the public-record dataset:

```sh
make import-fec
make import-irs
make import-fec-transfers
make dev
```

These imports publish sampled committee registrations, nonprofit filing-index records and verified committee-to-committee transfers. The transfer import checks its electronic filings and precise amounts against two pinned OpenFEC responses using the public demonstration key. A changed input stops the import before any database writes. The public mode starts empty until records are imported. Local browsing requires neither an account nor an external service. The [source manifests](ingestion/manifests.json) and [transfer manifest](ingestion/fec_transfers_manifest.json), together with the [publication policy](docs/privacy.md), describe eligible records, original terms and retained fields.

Enter a committee ID or EIN in the search box to open an organization and its cited official identifier. An EIN with or without a hyphen leads to the same record. An itemized transaction ID can lead to its financial claim and source versions. Use **Next search results** to continue a broad search with the same filters. Organization profiles group transfers by direction and currency. Follow **Underlying records** to the individual transfer and its published evidence.

Setup creates a local .env, private logins, a Compose volume and the database on 127.0.0.1:55432. Set EM_DB_PORT in the shell for a different database port and PORT for the web port. Run make stop to stop the database. Do not commit generated credentials.

### Native PostgreSQL alternative

Use a dedicated PostgreSQL 16.16 cluster. Set PGHOST, PGPORT, PGDATABASE and PGUSER for the local database owner. The database must already exist and the setup user needs role creation and database ownership. Tests also need permission to create disposable databases. The web uses a separate generated login. Configure scram-sha-256 authentication for the reader groups when using a Unix socket with peer authentication for the owner.

```sh
make DB=native setup
make DB=native demo
# In a separate terminal, with the same database settings:
make DB=native test
```

Use DB=native on import-fec, import-irs and dev too. The mode-specific web process receives its own reader credential. Run one development server per checkout. Production builds can serve both modes on separate ports.

## Verification and contribution

Install the pinned headless browser with `npx playwright install chromium --only-shell` (add `--with-deps` on a fresh Linux runner). Desktop and mobile Playwright/axe checks run against the built app.

`make test` runs integration tests on a disposable database, builds the web app, loads labeled synthetic fixtures and exercises actual HTTP navigation with both database readers. `make test-data` runs the database and connector checks alone. CI uses the same Compose entry points, npm dependency auditing and secret scanning. A live source refresh belongs to an explicit import, outside ordinary CI.

Work on feature branches and submit a PR. Keep schema changes in numbered SQL migrations, provide regression evidence and update the implementation plan. For an evidence correction, supply the record identifier, version, locator and proposed correction. Keep private material out of public issues.

## Project records

* [UI ownership and change map](docs/ui-governance.md) · `npm run ui:where -- filter-geographic-role` locates a named control.
* [Implementation plan and checkpoint evidence](docs/implementation-plan.md)
* [Roadmap and limitations](ROADMAP.md)
* [Architecture and local recovery](docs/architecture.md) · [Stack decision](docs/decisions/2026-12-03-local-research-stack.md)
* [Evidence and accounting methodology](docs/methodology.md) · [Source privacy](docs/privacy.md)
* [Permanent specification](docs/spec.md) · [Development principles](AGENTS.md)

The software is licensed under [AGPL-3.0](LICENSE). Source data retains its own conditions.

In the network explorer, select a node or relationship in the drawing or use **Inspect this network**. The selection URL retains the filters and depth. Open its source or full record, or close inspection to return to the selector.

To expand a single branch, inspect an entity and choose **Expand this entity’s connections**. The branch list lets you load another page or collapse the branch. Reloading the URL restores admitted branches under the same reader and filters.

Choose **Trace a path**, a target and a direction to inspect the shortest matching path in the current network table. The graph highlights the same ordered assertions shown in the cited step list. Transfer paths retain the reported amounts and currencies, including undisclosed amounts.

The network page can download its filtered table and citations as JSON. The HTTP contract is documented in [Network export v1](docs/network-export.md).
