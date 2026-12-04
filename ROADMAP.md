# Delivery status

| Area | Working today | Remaining work |
| --- | --- | --- |
| Foundation | Checksummed migrations, PostgreSQL readers, provenance, immutable source and assertion versions, explicit dataset boundaries. | Production hardening, backup drills, review and correction tools. |
| Discovery | Database-driven network, campaigns ordered by a disclosed metric, paginated name, alias, official identifier and transaction search, category, role, geography and date filters, stable profiles and evidence links. | Fuzzy and structured queries, geographic map, additional rankings and presentation of broader coverage. |
| Network and finance | Directed edges, linked nodes and evidence, zoom, in-place evidence inspection, branch-specific expansion and collapse, bounded neighbor pages, cited directed paths, shareable views and accessible table. Campaign boundary totals and organization-level incoming, outgoing and self-transfer ledgers in original currency, with individual transaction evidence. | Cross-view path searches, larger graph layouts, historical campaign boundaries, currency conversions and reconciliation across source systems. |
| Real sources | FEC committee registrations, IRS Form 990 index filings, and 29 reconciled 2017–2018 committee transfers retained locally under terms review. | Additional transfer cycles and types, Form 990 schedules, scheduled refreshes and review of new source versions. The public sample establishes no campaign memberships. |
| Governance and reach | Open software, a local demonstration JSON export of bounded network views, public methodology, published limitations and a contributor correction path. | Submission review, broader API resources and export formats, additional jurisdictions, institutional governance. |

The [implementation plan](docs/implementation-plan.md) records checks for the current slice. The complete MVP is evaluated against specification §38. Production deployment requires an explicit decision.

## Deferred items and triggers

These gates govern new work. The existing real-record samples remain in storage pending review. The network export is a local demonstration path. Real-data distribution needs legal review and the launch gate. No deferred implementation is authorized by this table alone.

| Item | Trigger | First step when triggered |
| --- | --- | --- |
| Raw source archive outside the database | Before the first import beyond bounded samples, or before the first scheduled sync | Content-addressed file storage with checksums, behind a storage interface |
| Scheduled synchronization | When any source needs a second import | Job runner, incremental update and amended-filing handling for that source |
| Full transaction ingestion | After 5.1, 5.4, 5.5 and 5.9 are complete and the source's terms record is founder reviewed | Committee-to-committee transactions for one cycle |
| Individual contributor records | After the people policy is approved and has had legal review | Source-specific publication policy |
| Additional data sources | One at a time, after a terms record reaches founder review | Connector manifest and terms record |
| Entity matching beyond exact identifiers | When two sources share entities with no common identifier | Candidate generation with manual review, using the 5.7 tables |
| Currency conversion and inflation adjustment | Before any total combines currencies or compares across years | Conversion metadata and a documented method in the metric registry |
| Automated network discovery | After full transaction data is loaded and the metric registry exists | One documented, versioned, tested algorithm |
| Materialized views, partitioning, a search service or a graph database | Only when a measured budget from 5.9 fails after query and index fixes | A decision record with the measurements |
| Multilingual names, transliteration and search | Before the first non-English source | Language-tagged names and per-language search configuration |
| Non-US privacy law | Before any non-US source, or before publishing people resident outside the US | Legal review of the jurisdiction |
| Public corrections and right-of-reply process | Before any public deployment with real data | Public request form and workflow on the 5.5 and 5.6 records |
| Takedown and legal-threat handling | Before any public deployment with real data | Written procedure and a contact address |
| Rate limiting, abuse and scraping controls | Before any public deployment | Request limits at the edge and per-route |
| Backup and restore drills | Before any deployment holding data that cannot be rebuilt from sources | Scheduled backups and a tested restore |
| Monitoring and privacy-respecting analytics | Before any public deployment | Structured logs and error reporting without search histories |
| Security review and threat model | Before any public deployment | Written threat model and dependency audit |
| Human accessibility review | Before any public deployment | Screen-reader and keyboard walkthrough of every route |
| Public API and bulk exports | After terms enforcement is tested and the pre-launch gate is passed | Read-only endpoints on the versioned contract |
| Community submissions | After the review, suppression and corrections workflows exist and have had legal review | Submission queue that never publishes automatically |
| Legal entity or fiscal sponsorship | Before accepting any money | Founder decision with legal advice |
| Donations or other funding mechanisms | After a legal entity or sponsor exists | Founder decision |
| Platform self-profile | When the platform has funding, an entity or institutional relationships to disclose | Entity profile using the standard evidence model |

## Pre-launch gate

No public deployment with real data until all of these are true.

- Every ingested source has a terms record at legal review.
- A lawyer has reviewed the privacy policy, the corrections process, the site terms and the claim statement templates.
- A lawyer has reviewed how inferred and disputed relationships are worded and displayed.
- The people policy is approved and enforced.
- The corrections, takedown and abuse procedures exist and have a working contact.
- Rate limiting, backups with a tested restore, monitoring, the security review and the human accessibility review are complete.
- The founder has approved the deployment in writing.

Legal review is also required at these earlier or separate points:

- Before publishing any individual's name from contributor data.
- Before ingesting any source whose terms are ambiguous or restrict redistribution or commercial use.
- Before accepting any money.
- Before offering bulk exports or a public API.
- Before ingesting non-US data or accepting user submissions.

A qualified lawyer supplies legal review. Record the outcome before crossing a gate.

---
