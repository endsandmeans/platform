# Agent pull request identity and protection of main

Accepted. The default branch is protected by the `protect-main` repository ruleset, which mirrors the ruleset of the same name in Relevant-Use/nullsheet-app:

- the branch cannot be deleted or force-pushed, and no actor can bypass the ruleset;
- changes arrive through a pull request with one approving review, a code-owner review ([CODEOWNERS](../../.github/CODEOWNERS)), and stale approvals dismissed on a new push; merge, squash and rebase merges are allowed;
- the GitHub Actions job `verify` from **Research atlas checks** must pass.

GitHub does not let an author approve their own pull request, and the repository has one maintainer. Agents therefore push branches and do not open pull requests themselves. The [Agent PR workflow](../../.github/workflows/agent-pr.yml) opens a draft pull request as the repository's agent GitHub App, and the maintainer reviews, approves and merges it. A pull request opened with the maintainer's own credentials cannot be approved and must be closed and reopened by the workflow: close it, then push to the branch again.

For stacked pull requests, merge the earlier pull request before approving the dependent one. A change to the merge base can dismiss an approval. Mark the dependent pull request **Ready for review** before requesting or submitting its code-owner approval. Check the review decision and required CI against the current head. [GitHub ruleset approvals](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/available-rules-for-rulesets) · [GitHub code owners](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-code-owners)

## One-time App setup (organization owner)

1. Organization **Settings → Developer settings → GitHub Apps → New GitHub App**. Name it `endsandmeans-agent`, set the homepage to the repository URL and clear **Webhook → Active**.
2. Repository permissions: **Contents: Read and write** and **Pull requests: Read and write** (Metadata: Read is automatic). Allow installation only on this account, then install it only on `endsandmeans/platform`.
3. Copy the App's **Client ID** and generate a private key.
4. Repository **Settings → Secrets and variables → Actions**: add the repository secrets `AGENT_APP_ID` (the Client ID) and `AGENT_APP_PRIVATE_KEY` (the full contents of the `.pem` file). Delete the downloaded key afterwards or keep it only in the private secret store.
5. Push any branch that contains this workflow and confirm a draft pull request opens with the App as author.

The workflow reads its definition from the pushed commit, so a branch created before this workflow reached `main` needs `main` merged into it before its next push opens a pull request.
