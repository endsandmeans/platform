# Existing public research projects

Official project documentation reviewed 2026-12-04. This comparison concerns the three research databases named in the product definition and two adjacent projects relevant to the proposed award and legislative-event records. No dataset, API response containing research records or third-party connector was imported. A classification below does not select the next publisher or grant permission to reuse its data.

| Project | Classification | Implication for Ends & Means |
| --- | --- | --- |
| LittleSis and Oligrapher | Reference only | Reuse the distinction between an inspectable relationship and its visualization. Existing graph entries require their own evidence and rights assessment. |
| OpenSecrets | Reference only | Its money-in-politics work overlaps the FEC lane. Current access and redistribution rights remain unverified. |
| ProPublica Nonprofit Explorer | Reference only | A researcher can inspect a nonprofit filing in an established reader. Keep local field provenance tied to the IRS release. |
| USAspending | Possible data source, subject to a terms record | A federal award can support a dated event. Its amount and recipient need their own source-specific accounting rules. |
| Open States / Plural Open | Reference only | A structured bill or vote can help locate an official legislative event. The publishing authority still has to substantiate the event. |

## LittleSis and Oligrapher

LittleSis records relationships between people and organizations in business and government. The project’s Oligrapher displays annotated relationship maps. Its maintained bulk-page source describes compressed JSON files for entities and relationships and links to an API. Its published terms source identifies **CC BY-SA 4.0** for the database and distinguishes the software and other site content. Current live API availability and the correspondence between the deployed terms and the repository version were **not verified**. The public site returned an access interstitial. No barrier was bypassed. [Project repository](https://github.com/public-accountability/littlesis-rails) · [Oligrapher](https://github.com/public-accountability/oligrapher) · [Bulk-page source](https://github.com/public-accountability/littlesis-rails/blob/main/app/views/pages/bulk_data.html.erb) · [Terms source](https://github.com/public-accountability/littlesis-rails/blob/main/config/pages/terms_of_use.en.md).

The overlap is the ability to follow a named edge. Here, a network is computed from a reader-admitted release, citations and explicit filters. An imported diagram or editor’s connection would not by itself establish an eligible primary-source relationship, institutional capacity or a financial transaction.

## OpenSecrets

The project’s OpenData guide describes campaign-finance and lobbying tables, its bulk-file format and a programmatic interface. The guide is dated **2015-06-12**. It describes attribution, noncommercial and share-alike terms and a separate permission path for commercial use. The project’s public repository catalog also lists API client software. Its current terms, current bulk availability, current API operation and any differences among present datasets were **not verified**. The current official open-data and terms URLs returned HTTP 403. Historical documentation cannot authorize a present connector. [Publisher’s OpenData guide](https://dkftve4js3etk.cloudfront.net/datadictionary/UserGuide.pdf) · [OpenSecrets repositories](https://github.com/opensecrets).

Both projects let a researcher examine political money. The current platform computes a scoped network from government filings and lets the reader reconcile each eligible committee transfer to its item and filing. Independent spending, lobbying, donor affiliations and industry attribution would each need a separate source definition, boundary and review.

## ProPublica Nonprofit Explorer

Nonprofit Explorer provides organization search, tax-return summaries and full filing documents when available. Its v2 API documents search and organization detail. Availability of a complete ProPublica bulk release for this application was **not verified**. The API links to ProPublica’s data terms, which require credit on publication, restrict raw standalone distribution and prohibit resale or sublicensing. Dataset-specific terms can differ. The IRS download catalog is a separate source with its own conditions. [Product and data sources](https://projects.propublica.org/nonprofits/contact) · [API v2](https://projects.propublica.org/nonprofits/api/) · [Data terms](https://projects.propublica.org/datastore/terms/).

The overlap is finding an organization and inspecting a return. Ends & Means currently reads a bounded federal filing **index** with source editions and field locators. The index alone cannot supply a grant amount, a mission statement or an ultimate funding source. Expanding to returns requires a deliberate source and terms decision.

## USAspending

Treasury’s catalog describes federal award, subaward and account data, including links between awards, transactions and recipients. The documented API covers award funding details and provides jobs for bulk award downloads. The catalog lists public access. A data-wide redistribution license and exceptions for third-party identifiers were **not verified** in those materials. The API implementation’s source-code license cannot settle those questions. [Treasury dataset catalog](https://catalog.data.gov/dataset/usaspending-gov-federal-award-subaward-and-account-data) · [Official API and bulk endpoints](https://api.usaspending.gov/docs/endpoints) · [API source](https://github.com/fedspendingtransparency/usaspending-api).

A dated award could overlap an official event or a documented financial relationship. An award ceiling, obligation, outlay and subaward represent different quantities. A future proposal must identify the publisher field and distinguish each amount before using a funding metric. Current campaign-finance transfers and nonprofit-index entries supply none of these measures.

## Open States / Plural Open

The project documents state legislative data, a key-based v3 JSON API and bulk releases including bills and legislators. Its bulk documentation describes a public-domain dedication except where otherwise noted. Its terms state that it claims no copyright in the data it collects, welcomes attribution and prohibits implying endorsement. The project also describes a transition of its web services into Plural. Live access using a newly issued key and upstream rights for an individual linked document were **not verified**. [Bulk documentation](https://open.pluralpolicy.com/data/) · [API v3](https://docs.openstates.org/api-v3/) · [Data terms](https://open.pluralpolicy.com/tos/) · [Service transition](https://docs.openstates.org/contributing/openstates-org/).

The overlap is identifying bills and votes that might appear on an official-event timeline. Ends & Means requires the issuing authority, event date and locator and carries a timing limitation when displaying nearby payments. A convenient normalized bill identifier alone cannot establish a particular outcome or its cause.

## Use at the next source decision

Apply the [provisional source-selection criteria](source-selection.md) before choosing a third source. If a proposal would use an outside project’s data, identify the exact dataset and edition, primary evidence, required attribution, commercial and redistribution conditions, privacy constraints and correction mechanism. Obtain the founder-reviewed terms record before implementing the connector. A partner discussion would require separate authorization.
