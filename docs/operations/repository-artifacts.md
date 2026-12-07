# Public repository artifacts

The repository holds application code, operating instructions, source policies and authored synthetic fixtures. Keep raw publisher files, private previews, databases and dumps outside Git. The standard local storage locations are ignored. Force-adding a file bypasses an ignore rule, so the required CI job also inspects Git objects.

Use the [repository split runbook](repository-split.md) to decide where to keep a file before staging it.

See the [mechanical disclosure guards](repository-split.md#mechanical-guards) for the private marker, paths, link, identifier and hook checks.

Run `make test-repository-artifacts` after staging. This checks the staged bytes even when the working file has changed since staging. CI checks the current tree and runs `python3 -m scripts.check_repository_artifacts --history` over every tree reachable from the checked-out commit. Removing a file in a later commit does not remove it from the earlier tree. The checks report object IDs and reasons without printing file contents or identifying filenames.

Outside `tests/fixtures/`, structured data files require a registered project purpose and are limited to **64 KiB**. The application dependency lock is recognized as build metadata. The registry lists the source manifests, terms records, configuration and dependency files used by this project. The registered NTEE crosswalk contains major-group labels and its taxonomy reference. Entity assignments belong in the synthetic fixture. SQL migrations and ingestion programs are checked as code. The gate rejects database dumps, archive signatures, external large-file pointers, raw publisher headers and return XML, including known signatures in renamed files. Synthetic fixtures may exceed the size limit. Dumps, packaged archives and recognized publisher records remain prohibited there.

To locate a rejected object privately, run `git rev-list --objects --all` or `git ls-files --stage` locally and match its object ID. Remove an unstaged or staged private artifact from the proposed change. If it already entered remote history, stop publication, identify the affected refs privately and obtain repository-owner approval for containment or an irreversible history rewrite. Do not paste identifying filenames, data or screenshots into public issues.

Detection covers known formats and repository locations. An arbitrary sentence, screenshot or invented file format cannot be certified synthetic from its bytes. The author and reviewer still inspect public examples and documentation. [Gate and file classifications](../../scripts/check_repository_artifacts.py) · [Staging and historical regression checks](../../tests/test_repository_artifacts.py).
