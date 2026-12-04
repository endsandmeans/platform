# Request and data paths

The reader applies [structured source terms](data-sources.md) before projecting any real records. Only the synthetic server offers a local network export. The dedicated local-sample reader can see the prepared FEC and IRS samples. The generic reader cannot. The application checks the database grant, local startup marker and local database address before returning a record.

A visitor opens the atlas, chooses a ranked network, selects a relationship and opens its cited source version. A separately sourced campaign remains available through search and browsing. The Next.js server binds values to PostgreSQL query parameters. Its connection pool uses a dedicated login with one reader group. Queries read security-barrier views in the api schema. The application checks its role at startup on the first query. It exposes read-only pages and no administrative endpoints.

Ingestion runs separately. A checksummed archive passes a source-specific field allowlist and deterministic sample into a single transaction. A namespace-qualified external identifier maps to a stable UUID. Source record versions, aliases, normalized filing links and run counts commit together. Updating an entity label preserves its previous name. A repeat of the same file reuses IDs. The provenance model and financial boundaries are described in [methodology](methodology.md).

The database separates public records and synthetic fixtures by a dataset discriminator and composite foreign keys. Publication views select a dataset from database role membership. The browser cannot switch datasets. The demonstration server uses its own login and a global banner. Proprietary or restricted source payloads are never selectable from the reader roles. Both modes share schema, UI and query code.

## Local operation and recovery

Use a dedicated local PostgreSQL cluster. Place retained native data and its Unix socket in owner-only private storage. Keep scratch space for disposable tests, verification downloads and logs. Preserve the original cluster when a publisher changes an archive and the retained historical sample can no longer be rebuilt from the current URL. The owner runs setup, migrations, imports and fixtures. Locally generated login files in .local/ and the Compose password in .env are private. Compose binds PostgreSQL to loopback. The web server binds to loopback. Native installations must permit password authentication for the generated reader logins. Set up ordinary host-level access controls before considering a deployment. No public deployment is configured.

Stop the local web process with Ctrl-C. Stop Compose with make stop; the named volume retains the database. Before an upgrade, take a private pg_dump in custom format. Restore it into a fresh dedicated database, run make setup against the restored database and verify counts, provenance and both reader modes before switching. Preserve secrets separately or explicitly provision replacement reader logins. Public observability, rate limiting at an ingress, scheduled backups and recovery drills are future operational gates.

The FEC transfer connector stages its reviewed source documents, organization identities and verified transfers in one PostgreSQL transaction. An immutable snapshot fingerprint prevents an old import from reactivating retired claims. Both reader modes continue to use the same publication views.

## Reviewing an exact-identifier match

The private `core.entity_match_candidate` joins two organization observations to the original attribute revisions. Open both cited field locators and compare their register, value, source versions and subjects. The method and version are fixed on the candidate. Each decision records a basis, operator and time. A candidate alone changes no published identity.

An authorized writer inserts `dataset`, `candidate_id`, `decision`, `survivor`, `decided_by` and `basis` into `core.entity_match_decision`. Use `merge` and the ID of a current root to combine groups. Use `reject` and a null survivor to reject a candidate. Use `split` and the active decision’s survivor to reverse its merge. The write serializes group changes and refuses cycles or multiple destinations. The reader resolves chains only while both cited observations and every profile on the chain are visible. Original source references and relationship endpoints remain immutable.
