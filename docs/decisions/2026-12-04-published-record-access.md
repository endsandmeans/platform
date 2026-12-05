# Indexed publication prototype for larger imports

**Status** · Keep the indexed reader opt-in for disposable synthetic databases. At one million transfers, all four routes met budget and all surviving citations and amounts reconciled after withdrawal. The full total timed out during invalidation and the rebuild took 250.83 s. Production adoption and larger imports require a bounded update path. [Benchmark and withdrawal controls](../operations/volume-test.md#publication-projection-prototype).

## Why the reader timed out

The original reader joined source eligibility, the latest accepted review and canonical endpoints across the full population. A single profile or few-link graph could also materialize every edge and its evidence dates. The original one-million-transfer fixture returned HTTP 500 on all four routes. Replacing endpoint name lookups and adding a covering review index in earlier trials did not satisfy the budgets.

## What the prototype stores

The [builder](../../scripts/publication_projection/prototype.py) snapshots the v1 demonstration reader's admitted sources, current identities, redirects, relationships, financial transfers, graph edges, filing fields, stated objectives, default anchor rankings, searchable relationship text and edition stamp. The bulk relationship query uses the v1 rules and statement templates with indexed endpoint and source joins. Financial rows retain their source, locator, revision, direction, unknown amounts and original currency. Generated funding records contain no filing-search fields or objective statements. Parity tests with the smaller mixed fixture cover those records.

Only the builder can change the private projection tables. The demonstration reader evaluates publication rules during refresh. Membership checks select the indexed path at read time. Hosted and local official roles use the original projections. The application continues to query named v1 resources. The two additive v1 views in migration 060 expose the default ranking and searchable text to both implementations. A filtered ranking still uses the scoped metric ledger. Search pages select the matching page before fetching financial display tokens and documentation. Traversal looks up eligible neighbors for each node, keeps the existing fanout and ordering, and looks up full records and supporting dates for the selected edge IDs. Documentation age uses the requested comparison day.

## What happens on withdrawal

A statement trigger on each source-of-truth table invalidates the entire projection in the same transaction as an insert, update, deletion or truncation. Readers then use the original publication rules. A full refresh acquires shared locks on those tables, evaluates the reader's records and publishes all indexed copies in one commit. An interrupted transaction cannot publish a partial refresh. A writer that arrives during refresh waits, then invalidates the result when its write commits.

This deliberately coarse invalidation makes the experiment reproducible. A single withdrawal can leave the whole dataset on the slower reader until the next rebuild, and a rebuild delays other writes. Before adoption, measure a representative pattern of writes and withdrawals, bound the time spent on the fallback reader and account for the additional disk and write cost. Test concentrated hubs and amendment histories as well as the uniform synthetic fixture. The set-based relationship query depends on the v1 eligibility and rendering rules in migration 055. An adopted implementation needs one maintained definition of those rules. Any incremental replacement must preserve transactionally current permissions and the parity checks in [the regression suite](../../tests/test_publication_projection.py).
