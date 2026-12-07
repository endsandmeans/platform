# Public and private repository rules

Before creating or committing a file, ask whether a stranger needs it to run the code, verify a published claim, or understand a public rule. If so, keep it public. Keep records of real-data results, operating cost or capacity, competitive analysis, pricing, funders, buyers, and unbuilt plans privately.

- **Public** — Code, migrations, ingestion programs and scripts, workflows, tests, synthetic fixtures, governance registries, specification, public decisions, permanent addenda, methodology, privacy, the public data contract, source terms records, and test documentation for public commands. The implementation plan, roadmap, and founder action register stay public and point to private material by name only.
- **Private** — Entity-match, suppression, and correction decisions on real records, real-data run records, cost and hosting estimates, landscape and competitor reviews, internal verification and design review reports, strategy, pricing, funder and buyer material, unbuilt plans, and supplement notes.
- **Ignored local storage** — Raw publisher downloads, database dumps, archives, and credentials stay outside both repositories' Git histories. [Repository artifact rules](repository-artifacts.md)

Public files may name private material. Keep links, quotes, and summaries of it out of public files, issues, pull requests, and commit messages. Private files may link to public files pinned to an exact commit SHA.

The private companion depends on the public platform. The public code builds, tests, and runs its synthetic demonstration independently. Supply real data through the ignored `data/private/` path and environment configuration.

Add one Markdown record in the private companion's `runs/` directory for each real-data run. Include the date, exact public commit SHA, source manifest digests, terms-record state, row counts and control totals, and identifiers for the decisions applied.

Any hosted instance runs an unmodified public commit and displays its SHA. Keep private patches out of deployed code. CI runs in the public repository. Adding workflows to the private companion requires founder approval.

To move a public file privately, copy it into the companion, record the public source SHA, delete the public copy, and fix links. State in the decision record that past versions remain publicly accessible in history and existing clones. Moving private material publicly requires founder approval and a pass through `make test-repository-artifacts` on the staged index.

If private material enters public history, follow the [containment procedure](repository-artifacts.md). A history rewrite requires repository-owner approval.

Outside contributions, including code pasted into issues, require a signed contributor license agreement before merge or cherry-pick. The text is pending legal review. [Contribution policy](../../CONTRIBUTING.md)

When unsure, keep the file private and raise the question by name in [founder actions](../founder-actions.md) with its decision trigger. A later move can publish material after approval. Anything already published remains available in history.
