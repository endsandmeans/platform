# Local research stack

Historical first-slice decision. The [database tooling decision](2026-12-04-database-tooling.md) supersedes the original migration and ingestion plumbing.

Accepted for the first working slice. PostgreSQL 16.16 runs in Compose or a dedicated native cluster. Plain SQL in migrations/ defines the data model. The v1 migration runner in scripts/db.py uses psql, a transaction, an advisory lock and SHA-256 checksums. A failed batch rolls back. Changing an applied migration fails setup. Add a numbered successor for schema changes.

Node 24.14.0, npm 11.9.0, Python 3.13.13 and PostgreSQL 16.16 are the reproducibility baseline. Runtime pins live in .node-version, .python-version, package.json, package-lock.json and compose.yaml. PostgreSQL uses its permissive PostgreSQL License. The JavaScript dependency tree is locked; Next.js, React and node-postgres use MIT licenses. Python ingestion and unittest use the standard library.

Next.js App Router renders TypeScript and React on the server. The interactive graph and its keyboard-accessible table use the same query results. The [UI ownership contract](../ui-governance.md) defines the current templates, control library, graph renderer and theme. Filter changes and traversal depth use shareable GET URLs. The first slice needs neither map tiles nor a separate graph or search service. Graph layout and map decisions can be revisited when coverage grows.

Python unittest on PostgreSQL and standard-library HTTP checks against a production Next build are the pinned test harnesses. Native and Compose modes share the migration, fixture and query paths. There is no AI or third-party service in the browsing path.
