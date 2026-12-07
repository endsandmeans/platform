# Independent review of accounting, schema and claim wording

**Review status** — Prepared for an independent human reviewer. Sign-off is open. The unpublished disclosure stays in the local review folder until approval. Review the commit being considered for launch and record the reviewed commit, reviewer role, date, findings, corrections, remaining limitations and disposition. The accounting, schema and claim wording each need a conclusion. An automated pass does not grant sign-off.

## Trace one figure

Run `make setup` and `make demo` using the [local setup instructions](../../README.md). Open the fictional Research Campaign A campaign. Find gross transfers of USD 205.25, open **Underlying records**, and follow a transaction to its filing and locator. Repeat for EUR. Change the network boundary and inspect its new ledger. The published data edition in the footer and citations must agree.

The accounting unit is one current, eligible transaction in its original currency. A network boundary is the anchor and the distinct endpoints of the selected network table, which may contain more records than the drawing. A source-declared campaign uses its documented, unchallenged membership. A profile uses its own entity identifier. The source classification, latest review, challenges and publication rules govern visibility. An unavailable newer revision cannot silently restore an older one. In each currency, gross is the signed sum of eligible known amounts touching the boundary. Unknown amounts contribute a transaction and an unknown-amount count. A bucket with no known amounts has a null monetary value.

## Recalculate an example by hand

Use B and C as the boundary. Each row below is a fictional source line. The fixed example at the start of the [property tests](../../tests/test_accounting_properties.py) exercises these exact values against PostgreSQL.

| Transaction | Directed line | Amount | Contribution |
| --- | --- | ---: | --- |
| 1 | A → B | USD 95 amended to 100 | External 100. Only the accepted amendment counts. |
| 2 | B → C | USD 30 | Internal 30. Both endpoints are inside. |
| 3 | C → C | USD −2.50 | Internal −2.50. The source supplies the signed correction. Count once. |
| 4 | B → D | USD 15 | Outgoing 15. |
| 5 | A → C | USD unknown | One unknown external amount. |
| 6 | A → B | EUR 19.99 | External 19.99 in a separate ledger. |
| 7 | A → B | USD 50 amended to 49 | Latest revision held. Neither amount counts. |
| 8 | A → B | USD 12 | Challenge present. Excluded from the financial ledger. |

The USD ledger contains **five transactions**, one with an unknown amount. External 100.00 + internal 27.50 + outgoing 15.00 gives gross **142.50**. The EUR ledger contains one known transaction totaling **19.99**. If the boundary is only C, the B → C transfer becomes external, C → C stays internal, and A → C remains an unknown incoming transfer. That USD ledger contains three transactions, gross 27.50, external 30.00 and internal −2.50. Its outgoing bucket is null. On C’s organization profile the self-transfer has its own direction. A known zero remains zero, even when positive and negative entries cancel. Two distinct lines with the same amount count twice. A transfer chain establishes no origin of the recipient’s funds.

## Follow the schema

The diagram shows the review-relevant path. A box labeled `core` is private storage. A box labeled `api` is part of the read-only contract. Dataset and record identity together scope the foreign keys. A source edition carries the publisher, edition, original fields, dates, terms, attribution and locator evidence.

```mermaid
flowchart TD
  Terms["core.source_terms"] --> Source["core.source_record · immutable editions"]
  Source --> Attribute["core.entity_attribute · field and locator"]
  Attribute --> Entity["api.entity · admitted identities"]
  Entity --> Relationship["api.relationship · classified statement"]
  Source --> Assertion["core.assertion · revision, endpoints and basis locator"]
  Assertion --> Transfer["core.transfer · transaction identity, version, signed amount and currency"]
  Citation["core.citation · supporting or challenging source"] --> Relationship
  Review["core.claim_review · append-only decisions"] --> Relationship
  Suppression["Suppression and identity-resolution decisions"] --> Relationship
  Assertion --> Relationship
  Template["core.claim_template_registry · wording edition"] --> Relationship
  Transfer --> Eligible["api.transfer · published financial lines"]
  Relationship --> Eligible
  Eligible --> Basis["api.boundary_transfer_basis · eligible rows and endpoint membership"]
  Basis --> Total["api.boundary_totals · separate currency groups"]
  Eligible --> Direction["api.entity_transfer_basis · incoming, outgoing, self"]
```

Inspect the [initial constraints](../../migrations/001_foundation.sql), [revision and evidence eligibility](../../migrations/035_period_projections.sql), [current relationship rendering](../../migrations/055_relationship_display_parts.sql), [boundary aggregation](../../migrations/019_network_boundaries.sql), [period and geographic filtering](../../migrations/036_period_filters.sql) and [public contract](../public-data-contract.md). Follow later migrations when reviewing another commit.

## Invariants and evidence

| Invariant to challenge | Location and check |
| --- | --- |
| Each admitted line touching the boundary belongs to exactly one of external, internal or outgoing. Duplicate or permuted member IDs leave the population unchanged. Gross is the sum of known bucket values. | [Generated ledger, independent Decimal oracle, and exact basis IDs](../../tests/test_accounting_properties.py). Includes empty boundaries, self-transfers, signed and unknown amounts. |
| Corrections replace prior values. A held successor or challenge removes the transaction. Distinct transactions with equal values remain separate. Splitting a signed amount preserves gross and changes the count. | [Property tests](../../tests/test_accounting_properties.py), [verified amendment and replay cases](../../tests/test_fec_transfers.py), [published withdraw/release path](../../tests/suppression_flow.py). |
| Original currency and date precision survive parsing. Geography and period filters select the same population for the amount and the ledger. A null sum is distinct from a known zero. | [Database accounting and precision checks](../../tests/test_data.py), [UI formatting](../../tests/format.mjs), [metric registry](../../apps/web/ui/metric-registry.json). |
| A relationship requires published supporting evidence and admitted endpoints. IDs in different registers are distinct. Split and merge decisions preserve provenance. Suppression propagates to downstream views and downloads. | [Resolution](../../tests/test_resolution.py), [suppression](../../tests/test_suppression.py), [people and institutional capacity](../../tests/test_person_publication.py), [HTTP reader paths](../../tests/person_flow.py). |
| An exact source, claim and metric edition travel with published values. Stale links cannot disclose a withdrawn record. An unmatched publisher control flags affected totals. | [Data edition tests](../../tests/test_data_version.py), [snapshot and withdrawal](../../tests/suppression_flow.py), [deliberately altered control](../../tests/reconciliation_flow.py). |
| The versioned wording template substitutes fields once, preserves quoted text and the evidence class, and identifies challenges. Objectives use quotations or publisher-assigned codes, and dated outcomes and beneficiary statements retain their attribution. | [Template registry](../../apps/web/ui/claim-templates.json), [database and template checks](../../tests/test_data.py), [objectives](../../tests/test_objectives.py), [outcomes](../../tests/test_outcomes.py), [reader interactions](../../tests/e2e/atlas.spec.mjs). |

## Review procedure and unresolved limits

1. Run `make test` on the documented runtime, or `make DB=native test` on a configured native PostgreSQL installation. Run `.local/python/bin/python -m unittest tests.test_accounting_properties -v` separately to isolate the generated ledger. Retain the commit, database version and failing example for each discrepancy. All generated filings stay in disposable databases.
2. Hand-check both boundaries above, inspect a held successor, and compare a challenged claim, its statement, the financial basis and the source locator. Compare the path from campaign and network totals to the same transaction. Check the unknown-amount and original-currency displays.
3. Read every relationship and entry template in the registry against its implementing field mapping. Check that documented, reported, inferred, disputed and unknown evidence cannot acquire stronger wording. Check that reimbursement, timing, co-membership or sharing a donor cannot create a claim of coordination, efficacy, causation or control.
4. Review one proposed failure case beyond the generated cases. Record which input or assumption would falsify the expected result. Resolve discrepancies touching record identity, access, financial results or evidence wording before approving that scope.

The generated population covers bounded combinations. It cannot establish publisher completeness, the quality of every upstream filing, a matching error rate beyond exact identifiers or the accuracy of future connectors. Filing-wide totals and sampled lines can have different populations. Unknown or incomparable controls stay visible. The million-record experiment missed all four response budgets and historical editions have no public replay service. Review the [publisher receipts](../data-sources.md#publisher-control-results), [measured scale results](../operations/volume-test.md) and [founder action register](../founder-actions.md) alongside these tests.
