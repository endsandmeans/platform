# Repository and account continuity

The organization owner completes the private account steps before granting access, opening a domain or hosting account, or deploying publicly, whichever comes first. The [founder action register](../founder-actions.md#account-continuity-procedure) contains the account settings and verification steps. This procedure describes what to retain and how to recover. It authorizes no invitations, new accounts or production changes.

## Current repository controls

| Control | Verified state | How to verify |
| --- | --- | --- |
| Code ownership | The [CODEOWNERS file](../../.github/CODEOWNERS) assigns a maintainer to all paths, including itself. GitHub’s CODEOWNERS validation returned zero errors on the feature branch at `f48171c`. The named account merged [PR #1](https://github.com/endsandmeans/platform/pull/1). | On the target branch, open the file and check GitHub’s validation. After it reaches the base branch, inspect the reviewer requested on a subsequent eligible ready-for-review PR. A draft or a PR authored by the sole code owner does not prove notification delivery. [GitHub code owners](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-code-owners). |
| Protected default branch | On 2026-12-07, the [`protect-main` ruleset](https://github.com/endsandmeans/platform/rules/28819593) was active on `main`. It required a pull request, one approving review, code-owner review, and the `verify` check from **Research atlas checks**. It listed no bypass actors. | Inspect the ruleset details and effective branch rules. Confirm the required check on the next eligible pull request. [Workflow](../../.github/workflows/check.yml) |
| Organization recovery | The verification record belongs in the private inventory. | Verify organization-wide two-factor authentication, recovery access and owner succession under the [account continuity procedure](../founder-actions.md#account-continuity-procedure). |

## Private inventory

Use a secure store accessible through the documented recovery path. For each existing account or credential record the provider and purpose, account owner role, ordinary login route, MFA method, backup method, secret-store item reference, recovery contact route, rotation or expiry, last verification date and dependencies. Store credential values in the secret manager. The inventory points to them. Start with GitHub organization ownership, checkout and CI credentials, local database login provisioning, publisher API access and the machine or encrypted backup that holds the local database. Add domain registration, DNS, hosting, billing and mail only when they exist.

To recover after losing the primary device, retrieve a backup factor or the off-device recovery codes through the private inventory. Sign in from a trusted device, restore a second factor, revoke missing-device sessions and credentials, replace used or compromised recovery material, and inspect repository and account audit history. If the owner is unavailable, use the designated second owner’s own account or the documented recovery process. Do not share an owner’s personal recovery codes to create a second administrator. Record the recovery and update the inventory.

The repository restores code, migrations, templates and synthetic fixtures. Recovery of private source snapshots and the database depends on the separate private backup and restore procedure. Never place raw records or backup credentials in this public repository. [Local recovery procedure](../architecture.md#local-operation-and-recovery).
