# Source handling and publication

The FEC and IRS samples are retained privately under [structured source terms](data-sources.md). Prepared terms permit bounded, local government samples. Real public deployment and export remain closed. The openFEC acceptable-use policy includes a commercial-use restriction. The existing bounded transfer workflow describes the retained sample and may run against generated test inputs.

The organization-level batch imports use pinned HTTPS sources. The transfer connector also verifies minimized, checksummed filing and disbursement responses from OpenFEC. Decode expected file layouts, retain allowlisted fields and discard the download after processing. Treat source text as untrusted. Link to the publisher's file, display its SHA-256 and record identifier, and retain historical source versions separately from the current interpretation. The recorded retrieval time is the import timestamp for the supplied bytes. Source files supplied offline may have been acquired earlier.

* **FEC.** Keep committee ID, committee name and committee type from the 2024 committee master. Exclude treasurer, addresses, candidate identifiers and all individual contributor records. The FEC permits use of political committee names and restricts certain uses of contributor information. [File description](https://www.fec.gov/campaign-finance-data/committee-master-file-description/) · [FEC use guidance](https://www.fec.gov/updates/sale-or-use-contributor-information/)
* **IRS.** Use the Form 990 annual e-file index, filtered to Form 990 and a nonempty organization name. Keep object ID, EIN, taxpayer name, return type, tax period and submission year. Treat EINs and filing IDs as text. Retrieve no XML, schedules, donor details or financial amounts. [Official download index](https://www.irs.gov/charities-non-profits/form-990-series-downloads) · [IRS disclosure guide](https://www.irs.gov/pub/irs-pdf/p5891.pdf)

The row eligibility, original archive digest, deterministic selection rule, denominator and imported count belong to each run. A revised upstream file fails closed until its digest, layout and terms have been reviewed. New source types and broader redistribution need their own review. No software license is applied to third-party data. Individual-contributor ingestion requires separate founder approval under §17. Keep datasets, database dumps, credentials and private correction records out of Git.

### FEC committee transfers

The transfer import retains only committee IDs and registered committee names, item identifiers, filing metadata, dates and amounts. It reads no individual contributor file. The organization gate runs before any descriptive transfer fields are retained. Treasurer names, addresses, employer, occupation and memo contents are excluded from persisted records. The historical committee master supplies labels and preserves newer published names. Reuse conditions travel with the exported source references. [FEC transaction layout](https://www.fec.gov/campaign-finance-data/any-transaction-one-committee-another-file-description/) · [FEC transaction codes](https://www.fec.gov/campaign-finance-data/transaction-type-code-descriptions/) · [OpenFEC documentation](https://api.open.fec.gov/developers/) · [FEC use guidance](https://www.fec.gov/updates/sale-or-use-contributor-information/)

One import issues two bounded API requests using the public `DEMO_KEY`. A rate-limit response stops that run. Local browsing has no API dependency. Supply pinned input copies with `.local/python/bin/python -m ingestion.fec_transfers --transactions FILE --committees FILE --filings FILE --disbursements FILE` to reproduce a reviewed release offline. [Transfer manifest](../ingestion/fec_transfers_manifest.json) · [API key limits](https://api.data.gov/docs/rate-limits/)

## Withholding and releasing a record

An authorized database writer can withhold an entity, assertion, attribute or source. Use its dataset and public record ID, an operator identifier, a reason category and a private explanation. Name and attribute IDs appear in their source citations. Assertion IDs appear in evidence URLs. A second event releases the same target. The original data, citations, reviews and both decisions stay in private storage. Review access to this private history separately from public display.

The following example applies only to the fictional demonstration. Use parameterized values for operator input. The public notice is optional and contains only a neutral withholding message.

```sql
INSERT INTO core.suppression_event
    (dataset,kind,target_id,action,reason,explanation,decided_by,show_notice)
VALUES
    ('synthetic','assertion','00000000-0000-0000-0000-0000000000ca',
     'suppress','correction','Fictional amendment under examination','Fixture editor',true);
```

To restore the record, insert an event with the same dataset, kind and target ID, action `release`, a reason and explanation for release, the actual operator, and `show_notice=false`. The database checks target existence, serializes decisions for that target, and rejects repeated or out-of-order transitions. Available reason categories are `correction`, `privacy`, `legal`, `terms_change` and `error`. Rule or terms decisions still govern eligibility after release.

A claim suppression covers the claim key across revisions. A source suppression covers all versions of that publisher record. An attribute suppression covers the same field and series on that entity, including historical names. Suppressing a required identity field also hides the profile and its relationships. A withheld support or challenge removes the relationship from display and accounting. Withholding an official subject, field or claim can also withhold its single-record source documents because their keys, links or raw fields could reconstruct the withheld fact. Unrelated records retain their own evidence. Check the current reader, separate download and previous source links when reviewing the result.
