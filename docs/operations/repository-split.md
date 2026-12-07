# Public and private repository rules

Before creating or committing a file, ask whether a stranger needs it to run the code, verify a published claim, or understand a public rule. If so, keep it public. Keep records of real-data results, operating cost or capacity, competitive analysis, pricing, funders, buyers, and unbuilt plans privately.

- **Public** — Code, migrations, ingestion programs and scripts, workflows, tests, synthetic fixtures, governance registries, specification, public decisions, permanent addenda, methodology, privacy, the public data contract, source terms records, and test documentation for public commands. The implementation plan, roadmap, and founder action register stay public and point to private material by name only.
- **Private** — Entity-match, suppression, and correction decisions on real records, real-data run records, cost and hosting estimates, landscape and competitor reviews, internal verification and design review reports, strategy, pricing, funder and buyer material, unbuilt plans, and supplement notes.
- **Ignored local storage** — Raw publisher downloads, database dumps, archives, and credentials stay outside both repositories' Git histories. [Repository artifact rules](repository-artifacts.md)

Private files may link to public files pinned to an exact commit SHA.

The private companion depends on the public platform. The public code builds, tests, and runs its synthetic demonstration independently. Supply real data through the ignored `data/private/` path and environment configuration.

Add one Markdown record in the private companion's `runs/` directory for each real-data run. Include the date, exact public commit SHA, source manifest digests, terms-record state, row counts and control totals, and identifiers for the decisions applied.

Any hosted instance runs an unmodified public commit and displays its SHA. Keep private patches out of deployed code. CI runs in the public repository. Adding workflows to the private companion requires founder approval.

To move a public file privately, copy it into the companion, record the public source SHA, delete the public copy, and fix links. State in the decision record that past versions remain publicly accessible in history and existing clones. Moving private material publicly requires founder approval and a pass through `make test-repository-artifacts` on the staged index.

If private material enters public history, follow the [containment procedure](repository-artifacts.md). A history rewrite requires repository-owner approval.

Outside contributions, including code pasted into issues, require a signed contributor license agreement before merge or cherry-pick. The text is pending legal review. [Contribution policy](../../CONTRIBUTING.md)

When unsure, keep the file private and raise the question by name in [founder actions](../founder-actions.md) with its decision trigger. A later move can publish material after approval. Anything already published remains available in history.

## What public documents may contain

Public disclosure includes repository files, commit messages, branch names, pull request titles and descriptions, review comments, issues, and CI logs. Anyone can read the logs for this public repository.

Publish procedures, gates, controls and their verification steps. Describe roles. The maintainer's GitHub handle and a reviewer name required by a terms approval record are exceptions. Public URLs, commit SHAs and pull request links are suitable. Use synthetic examples or terms-permitted aggregate counts from bounded samples. Name private material without quoting, summarizing or deep-linking it. Publish a control's state after it is in place and verified.

Keep credentials, tokens, recovery codes, secret-store references and private keys out of public material. Exclude email addresses, phone numbers, physical locations, contact lists and account identifiers. Withhold the names, identifiers, URLs and individual results of real subjects used in checks and reviews. Real-record match, suppression and correction decisions belong privately. So do costs, prices, vendor plans, hosting capacity, funders, buyers, and plans outside the public roadmap. Keep operational hostnames, IP addresses, network layout and backup locations private.

Record unresolved security weaknesses in the private inventory. Publish the verified fixed state after correction. Where a public procedure needs a private fact, use a placeholder such as “recorded in the private inventory”.

Before pushing, review the diff, commit messages, and pull request text against these rules. The guards below recognize specific shapes. A paraphrase or identifying prose still requires human review.

## Mechanical guards

Run `make test-repository-artifacts` after staging. Run `python3 -m scripts.check_repository_artifacts --current-tree` to inspect the committed tip and use `--history` to inspect reachable history. The checker is deterministic and offline. Reports identify Git objects and reasons. Use the [artifact procedure](repository-artifacts.md) to locate the files privately.

| Guard | Coverage and limits |
| --- | --- |
| Private marker | Blocks a literal marker anywhere in any staged, current, or historical blob. Every private file carries it. Copies with the marker removed or rewritten require review. |
| Private paths | Blocks registered private paths in the staged index and current tree. History retains earlier legitimate public copies. Add future moves to the [disclosure registry](../../governance/repository-disclosure.json). Renamed material still needs review. |
| Private links | Blocks direct web URLs to paths inside the private companion in the index, current tree and history. Root references are permitted. Link aliases, encoded URLs and copied prose require review. |
| Identifier shapes | Checks FEC committee identifier and EIN shapes in staged and current Markdown, JSON and source files. Synthetic fixtures, source terms and registered source manifests are excluded. Add a reviewed entry in the disclosure registry for each legitimate identifier. A matching shape alone does not establish identity. |
| Local Git hooks | `make setup` installs the public hooks. The commit hook runs the staged checker and any installed Gitleaks with redaction. The push hook accepts the canonical public remote. The private companion has its own remote hook and installation instructions. Hooks can be skipped. Required CI still enforces the artifact and secret checks. |
| Hosted secret scanning | GitHub secret scanning and push protection cover supported secret formats. CI also scans committed history with Gitleaks. Human review remains necessary for other disclosures. |
