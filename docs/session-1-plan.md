# Session 1 implementation plan

The permanent [specification](spec.md) defines the product. This plan tracks the fourteen deliverables in §41 and the decisions that move them forward. Update each checkpoint when its evidence changes. The stopping point is a tested data layer and a pull request for review.

| Checkpoint | Deliverables and acceptance evidence | Status |
| --- | --- | --- |
| Baseline (§41.1–3) | Inspect upstream history, files, license and toolchain. Preserve the specification byte for byte. | Verified. Upstream main at 88135a1 contains LICENSE (AGPL-3.0), README.md and .gitignore. SHA-1 repository. Local Python 3.13.13, Node 24.14.0 and npm 11.9.0. Docker and PostgreSQL commands absent from PATH. |
| Reproducible setup (§41.4–8) | Record principles and tool pins, provide Make and Compose entry points, replay checksummed migrations on a clean PostgreSQL database, verify the application role. | In progress. Use a private local PostgreSQL instance for the native path. |
| Model and queries (§41.9–11) | Trace a relationship to its source and record version, load synthetic data twice, follow a bounded cycle, reconcile campaign flows by currency, filter by geography, category and date. | Planned. |
| Regression gates (§41.12–13) | Exercise §33 at the database boundary, document remaining UI and connector cases, run fresh setup and repeat setup, run the CI workflow. | Planned. |
| Handoff (§41.14 and §40) | Document architecture, evidence, accounting, setup, security, roadmap, reproducible checks and limitations. Open a feature-branch PR; founder review precedes merge. | Planned. |

## Later sessions

Session 2 delivers the database-driven discovery homepage, universal search, working filters, stable profiles, interactive graphs, evidence inspection and persistent demonstration labels. Acceptance requires a person to go from homepage to network to source on desktop and mobile.

Session 3 delivers manifest-scoped FEC and IRS connectors, lawful organization-level samples where available, retry and amendment checks, and coverage computed from ingestion history. Source, record type, jurisdiction and period define each import.

After these slices, use §37 for deeper accounting, discovery, additional sources, community workflows and global coverage. Track implementation in the roadmap; the full MVP gates are in §38.
