# Proposed publication projection for larger imports

Status: proposed. Before authorizing a larger import, reproduce the [volume measurements](../operations/volume-test.md) and review the rights and withdrawal behavior of a prototype. Local bounded samples retain the current reader.

The million-transfer fixture exceeded all four HTTP budgets. The current reader recomputes publication eligibility and canonical endpoint identities across the full dataset before it can supply bounded pages. Replacing per-row name lookups with endpoint joins and testing an indexed latest-review lookup did not bring the routes within budget. Those experiments ran only in the disposable database.

Prototype an indexed PostgreSQL projection of eligible versioned relationships, including canonical endpoints, latest review, supporting source, precise dates, structured transfer fields and rendered search text. Derive endpoint indexes, counts, rankings and full-text or substring search candidates from that projection. Reuse the established population and template rules. Keep current permission checks on the read path. Invalidate affected rows in the transaction that suppresses a source, changes terms, withholds a review or changes an identity decision. A refresh that can serve stale permissions is unsuitable.

Before adoption, compare the projection and existing reader for every reader role, amendment, withheld challenge, merge, split, term withdrawal and release. Require exact agreement on citations, counts and amounts, including after an interrupted refresh. Rerun all four HTTP budgets and measure index storage and write cost. The first experiment requires no external search or graph service. A full import and a public deployment have separate approval triggers.
