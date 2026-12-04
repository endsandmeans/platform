# Source terms and attribution

Ends & Means collects, stores, displays and redistributes third-party data only as each source's license, terms of use, API terms and applicable law allow. Every source has a recorded terms review before any of its records are ingested. Each record carries its source's attribution, display, redistribution, personal-data and commercial-use conditions, and the platform enforces them in display, search, export and API. Where terms are unclear, conflicting or changed, the affected data is withheld from publication until reviewed. Public accessibility of information is not treated as permission to reuse it.

## Review authority

Unreviewed and automated-summary sources stay closed. A recorded founder review can authorize local development within the reviewed scope. Legal review requires a qualified lawyer and is a separate gate for restrictive or ambiguous terms, real public APIs, bulk distribution and deployment. The synthetic terms apply only to generated demonstration records.

## Founder review packet

Both records await founder review. An automated summary was prepared on December 4, 2026. The reviewer and human review date are empty. Each manifest records its exact URLs, saved texts, SHA-256 digests, review fields and scope. Setup mirrors the manifest in the database. The following permissions describe proposed local use after all applicable gates.

| Field | FEC | IRS |
| --- | --- | --- |
| Source and scope | Registered committee identity and verified committee-to-committee filings from the master, OTH and Schedule B. | Organization-only metadata from the Form 990 e-file index. |
| Terms and saved copies | [Contributor-use policy](https://www.fec.gov/updates/sale-or-use-contributor-information/), [openFEC API terms](https://github.com/fecgov/FEC/blob/master/TERMS-OF-SERVICE.md), [acceptable use](https://github.com/fecgov/FEC/blob/master/ACCEPTABLE-USE-POLICY.md) and [privacy policy](https://www.fec.gov/about/privacy-and-security-policy/). All four snapshots and digests are listed in the [FEC record](../ingestion/terms/fec.json). | [IRS.gov use of content](https://www.irs.gov/about-irs/use-of-content-from-irsgov). The [IRS record](../ingestion/terms/irs.json) points to its saved text and digest. |
| License or terms | FEC disclosure rules and openFEC conditions. The API supports attributed display and analysis, prohibits false representation and implied endorsement, and limits use. | Federal-employee works may be copied. IRS requests credit. Separate third-party rights and restrictions on implying endorsement apply. |
| Attribution | Source: Federal Election Commission, including the openFEC API. | Source: Internal Revenue Service, Form 990 Series e-file index. |
| Display, redistribution, export | Local display proposed. Redistribution and export withheld. | Local display proposed. Redistribution and export withheld. |
| Rate limits | Demo key limited to 30 requests per hour and 50 per day per IP. Stop on throttling and respect the service-specific limit. [API gateway limits](https://api.data.gov/docs/developer-manual/) | No numeric limit identified for the index download. Use a bounded download and stop on throttling. |
| Personal data | Exclude individual contributors, contact details and addresses. | Exclude contact details, personal identifiers, contributor and officer information. No attachments or returns. |
| Commercial use | The acceptable-use policy prohibits commercial use of campaign-finance information, including model training. Contributor data also carries statutory sale and solicitation restrictions. | Website permission covers federal-employee works. No assumption of reproduction rights for third-party filer content. |
| Open question and gate | Legal review is required under §8 before further ingestion. Confirm the combined bulk/API scope and how transformed values must be attributed. | Legal review is required while the scope of third-party rights in filer-supplied names remains unresolved. |
| Current effective state | Automated summary, withheld from ingestion, display, search, API and export. | Automated summary, withheld from ingestion, display, search, API and export. |

For either source, the founder reads the saved terms and records their own decision from the repository root. Replace `fec` with `irs` for the IRS. Use the same database environment as setup.

```sh
python3 -m ingestion.source_terms approve fec --reviewer "Your full name"
```

The command verifies the saved copies against the live policies, records the reviewer's name, UTC timestamp and decision fingerprint, and updates the database mirror. Commit the changed policy manifest. Founder review leaves a legal hold in place. A qualified lawyer must supply the legal decision and scope before ingestion in this case.

Run `python3 -m ingestion.source_terms check` to compare both live terms sets with the saved versions. The checker compares normalized article text and outbound links for HTML, and normalized Markdown for the API policies. A change, unreadable article or failed fetch flags the affected database policy. Setup preserves the flag. Re-review the new terms and preserve the replacement snapshots and decision in Git before clearing it.

The [synthetic record](../ingestion/terms/synthetic.json) authorizes only project-authored demonstration data. Reader credentials cannot modify terms. Every displayed source supplies its required credit. The real-data export route is closed under the pre-launch gate.
