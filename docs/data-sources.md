# Source terms and attribution

Ends & Means collects, stores, displays and redistributes third-party data only as each source's license, terms of use, API terms and applicable law allow. Every source has a recorded terms review before any of its records are ingested. Each record carries its source's attribution, display, redistribution, personal-data and commercial-use conditions, and the platform enforces them in display, search, export and API. Where terms are unclear, conflicting or changed, the affected data is withheld from publication until reviewed. Public accessibility of information is not treated as permission to reuse it.

## Review authority

No terms record means ingestion is closed. Prepared, checksummed terms allow bounded local samples from an official government publisher. A founder review is required before exceeding the sample, ingesting a non-government source, deploying its data publicly or exporting it. Legal review requires a qualified lawyer and is a separate gate for restrictive or ambiguous terms, real public APIs, bulk distribution and deployment. The synthetic terms apply only to generated demonstration records.

## Publisher focus codes

Checkpoint 4.2 uses an authored synthetic NTEE register. The existing IRS Form 990 index sample supplies no NTEE assignments. The candidate official record type is the IRS Exempt Organizations Business Master File extract, field NTEE_CD. Before taking any sample, prepare a record-type terms review covering attribution, field selection, permitted display and redistribution. The fictional register grants no permissions for an IRS extract. [IRS file description](https://www.irs.gov/pub/irs-soi/eo-info.pdf)

## Geographic reference for the existing filing jurisdiction

The one real geographic entry maps the federal filing jurisdiction already present in the local samples to country code `US`. The IRS identifies that code in the Form 8975 instructions and explains its relationship to ISO 3166-1. Source checked December 4, 2026. The reference includes the publisher URL, section locator and existing IRS terms key. The IRS asks for credit when reusing its federal-employee content and distinguishes third-party material. The prepared review permits this one local reference. Public deployment and export remain gated. No country list or additional filing population was imported. [IRS Form 8975 instructions](https://www.irs.gov/instructions/i8975) · [IRS content terms](https://www.irs.gov/about-irs/use-of-content-from-irsgov).

## Source review packet

Both official government records are prepared for bounded local use. No founder decision is currently due. The summaries were prepared on December 4, 2026. The reviewer and human review date are empty. Each manifest records its exact URLs, saved texts, SHA-256 digests, review fields and scope. Setup mirrors the manifest in the database. The following permissions describe proposed local use within the bounded local sample.

| Field | FEC | IRS |
| --- | --- | --- |
| Source and scope | Registered committee identity and verified transfers from the master, OTH and Schedule B. The prepared scope also covers Schedule E and candidate and contest fields for local research. | Organization-only metadata from the Form 990 e-file index. |
| Terms and saved copies | [Contributor-use policy](https://www.fec.gov/updates/sale-or-use-contributor-information/), [openFEC API terms](https://github.com/fecgov/FEC/blob/master/TERMS-OF-SERVICE.md), [acceptable use](https://github.com/fecgov/FEC/blob/master/ACCEPTABLE-USE-POLICY.md) and [privacy policy](https://www.fec.gov/about/privacy-and-security-policy/). All four snapshots and digests are listed in the [FEC record](../ingestion/terms/fec.json). | [IRS.gov use of content](https://www.irs.gov/about-irs/use-of-content-from-irsgov). The [IRS record](../ingestion/terms/irs.json) points to its saved text and digest. |
| License or terms | FEC disclosure rules and openFEC conditions. The API supports attributed display and analysis, prohibits false representation and implied endorsement, and limits use. | Federal-employee works may be copied. IRS requests credit. Separate third-party rights and restrictions on implying endorsement apply. |
| Attribution | Source: Federal Election Commission, including the openFEC API. | Source: Internal Revenue Service, Form 990 Series e-file index. |
| Display, redistribution, export | Local display proposed. Redistribution and export withheld. | Local display proposed. Redistribution and export withheld. |
| Rate limits | Demo key limited to 30 requests per hour and 50 per day per IP. Stop on throttling and respect the service-specific limit. [API gateway limits](https://api.data.gov/docs/developer-manual/) | No numeric limit identified for the index download. Use a bounded download and stop on throttling. |
| Personal data | Exclude individual contributors, contact details and addresses. | Exclude contact details, personal identifiers, contributor and officer information. No attachments or returns. |
| Commercial use | The acceptable-use policy prohibits commercial use of campaign-finance information, including model training. Contributor data also carries statutory sale and solicitation restrictions. | Website permission covers federal-employee works. No assumption of reproduction rights for third-party filer content. |
| Open question and gate | Qualified legal review remains required before a use that crosses the commercial/redistribution gate. Confirm the combined bulk/API scope and how transformed values must be attributed. | Resolve third-party rights with qualified counsel before any expanded or public use that relies on such rights. |
| Current effective state | Prepared. At most 30 sample candidates per pinned run, local ingestion/display/search only. Real public deployment and export remain closed. | Prepared. At most 30 sample candidates per pinned run, local ingestion/display/search only. Real public deployment and export remain closed. |

For either source, the founder reads the saved terms and records their own decision from the repository root. Replace `fec` with `irs` for the IRS. Use the same database environment as setup.

```sh
.local/python/bin/python -m ingestion.source_terms approve fec --reviewer "Your full name"
```

The command verifies the saved copies against the live policies, records the reviewer's name, UTC timestamp and decision fingerprint, and updates the database mirror. Commit the changed policy manifest. Run the approval command only at its decide-by trigger. A founder decision cannot grant rights the provider withholds or supply a qualified legal review. The current prepared policy already permits the bounded local sample.

Run `.local/python/bin/python -m ingestion.source_terms check` to compare both live terms sets with the saved versions. The checker compares normalized article text and outbound links for HTML, and normalized Markdown for the API policies. A change, unreadable article or failed fetch flags the affected database policy. Setup preserves the flag. Re-review the new terms and preserve the replacement snapshots and decision in Git before clearing it.

The [synthetic record](../ingestion/terms/synthetic.json) authorizes only project-authored demonstration data. Reader credentials cannot modify terms. Every displayed source supplies its required credit. The real-data export route is closed under the pre-launch gate.


## Publisher control results

The following are counts of the pinned publisher file or of its bounded matched items. They do not certify a whole reporting population.

| Local source receipt | Publisher control and observed result | Remaining limit |
| --- | --- | --- |
| FEC 2023–2024 committee master | The retained sample contains 30 registrations and 30 persisted registration assertions. | The live archive checksum changed. The originally pinned full-file row count could not be independently reproduced. Its archive comparison is unavailable. Keep the original pin and retained sample until a source revision is reviewed. |
| IRS 2024 submission index | 728,719 publisher CSV records and 728,719 rows read. The connector identified 363,100 eligible entries and persisted all 30 selected filings. | The index has no financial control totals. |
| FEC 2017–2018 committee transfers | 1,015,198 publisher transaction rows and 1,015,198 rows read. The 29 matched items from 30 candidates produced 29 persisted transfers. Their exact itemized sum and the persisted sum each equal USD 1,642,842.85. | All 28 distinct filing summaries supplied total disbursements. The sample covers one class of outgoing transfers. Whole-filing totals are explicitly incomparable. |

The 2023–2024 committee URL returned SHA-256 `2af4fcef1cae621a973fcbe0e70b86cbc497f345efbaeaebe3cb2883a353b780` on December 4, 2026. The retained manifest specifies `433a7694b0cd74dd6a9e54793afb28604b707f2f045c8a26679775bd207e2af7`. The check rejected the different archive. Whether the underlying rows changed is unknown. The normalized bounded IRS index, FEC transfer archive, 2017–2018 committee register and minimized filing and item responses matched their stored checksums. Do not update a pin merely to make a comparison pass.

The §4.6 source check on December 5, 2026 covered the filed position, amount, spender and candidate identifier, and the candidate register’s office, state, district and election year. The local fixture uses those fields with fictional records. Real candidate intake remains subject to the existing people-policy review. [Independent expenditures field description](https://www.fec.gov/campaign-finance-data/independent-expenditures-file-description/) · [Candidate master field description](https://www.fec.gov/campaign-finance-data/candidate-master-file-description/).
