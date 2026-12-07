# Public data contract v1

The PostgreSQL schema `api` is version 1. The [contract inventory](../governance/api-v1.json) lists each view's columns in ordinal order with PostgreSQL types, and each function's named arguments, defaults and result type. A consumer can read `SELECT major_version FROM api.contract_version` before accessing records. This number identifies the SQL interface. The value in `api.data_version` identifies the contents and methodology available to the current reader.

The web application connects with a dedicated login using the PostgreSQL catalog search path and explicitly qualifies product objects with `api.`. It verifies the version and its reader permissions before loading data. Each reader receives schema usage, view selection and function execution. The [source terms](data-sources.md) govern which records qualify. Two readers using v1 may see different records. Empty results are valid.

| Workflow | Entry points |
| --- | --- |
| Find an entity and trace its names | `entity`, `alias`, `entity_identifier`, `entity_attribute`, `entity_redirect` |
| Inspect institutional capacity | `person_capacity` identifies the admitted person, institution, exact source field and reviewed role. |
| Inspect an assertion and its source | `relationship`, `edge_record`, `evidence`, `entity_source`, `source`, `filing_field`, `source_conditions` |
| Explore a network or calculate totals | `anchor_metric_records`, `walk`, `boundary_transfer_basis`, `boundary_totals`, `entity_transfer_basis` |
| Date supporting evidence | `relationship_documentation` and `source_documentation` expose original periods, contributing source IDs, age bounds, comparison day and policy version. `relationship_age_policy` identifies the current threshold. `documentation_age` accepts an explicit day for reproducible comparison. |
| Check publisher controls | `coverage.reconciliation_status` and `coverage.reconciliation_checks` describe the visible receipt. `unreconciled_assertion` lists only visible contributing assertion IDs affected by failed controls. Exact filing control amounts stay private. |
| Identify a release and method | `data_version`, `metric_definition`, `coverage`, `contract_version` |
| Read live synthetic pattern counts and page evidence | `public_mixed_pattern_summary` returns exact count strings for all methods when no method is selected. A selected method limits the count, evidence and up to 26 cursor IDs to that method. Evidence is limited to 25 requested organizations. With `evidence_only`, the routine returns evidence without counts or cursor IDs. The official reader receives null. |
| Read a live synthetic profile comparison and diagram | `synthetic_profile_analysis` returns both results from one admitted transfer population. The comparison uses documented transfers. The diagram uses the complete admitted population in the selected currencies. Numeric results inside the JSON arrays are strings, and the official reader receives empty arrays. |
| Read synthetic focus-code assignments | `synthetic_focus_code_assignments` returns the current documented registration codes and their original attribute and source IDs. The official reader receives no assignments. |

Use named columns. New views, distinct function signatures and columns appended to views can be additive. Preserve existing column names, ordinal positions, types, function inputs, defaults, result shapes and grants. Treat changes to units, scope, identity or the meaning of a field as breaking even when SQL types stay the same. Publish a breaking interface in a sibling schema (for example `api_v2`), migrate consumers explicitly and continue serving v1. Record corrections, withdrawals and editioned calculation changes through the existing review and methodology mechanisms.

When extending v1, inspect the catalog with `python -m scripts.api_contract` using the project interpreter and database environment. Review the inventory diff against the previous contract before committing it. `make test` compares the inventory with a freshly migrated database, exercises both reader roles, checks query references and drives the HTTP application. The [local synthetic JSON download](network-export.md) has its own response schema and access boundary.
