# Enforce source terms at ingestion and projection

**Status** The rights mirror, drift and attribution design remains in force. Addendum 2 supersedes the original founder-review requirement for bounded local government samples.

Connector manifests point to a versioned policy and saved publisher terms. Setup verifies the copies and mirrors the policy in PostgreSQL. The importer checks eligibility before opening an input, then checks again in its write transaction under a row lock. A source record references its policy and retains its own clearance flag. A source-specific drift flag survives setup and closes access without modifying the immutable source.

The display projection joins eligible terms before projecting a source, entity or import run. Graphs, search and totals use those projections. The local demonstration export rechecks the source permissions before serialization. The real-record API returns 404 until distribution clears the separate launch gate.

The rights record distinguishes the proposed use from the human decision and the effective permission. A founder decision records the reviewer, timestamp and digest of the actual policy. A qualified legal review is required for a scope with a commercial restriction or unresolved rights. The [review packet](../data-sources.md) records the active holds.
