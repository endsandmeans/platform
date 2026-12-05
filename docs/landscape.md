# Existing public research projects

Official project documentation reviewed 2026-12-04. This comparison concerns the three research databases named in the product definition and two adjacent projects relevant to the proposed award and legislative-event records. An [expanded scan](#expanded-scan) on the same date covers about forty further projects at a lower verification standard. No dataset, API response containing research records or third-party connector was imported. A classification below does not select the next publisher or grant permission to reuse its data.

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

## Expanded scan

A second scan on 2026-12-04 widened the comparison to five areas: influence and power-mapping databases, political money and lobbying trackers, nonprofit and grant-flow mapping, reusable open-source tooling, and non-US or recently launched projects. It used web search and page fetches. Unlike the five entries above, many findings rest on news coverage, project blogs or fetch summaries rather than official terms pages. Treat every rights, status and feature claim below as **not verified** under the research rules until the official page is opened again and recorded. No data was downloaded or ingested.

### Summary

No project found combines all of the following: a discovery-first page of ranked networks, a citation for every relationship, immutable assertion versions with field locators, ledgers reconciled to publisher totals, verbatim objectives, outcomes recorded without causal claims, no runtime AI, and open, self-hostable software.

* **Closest in product shape:** Tech Influence Watch. It groups committees into networks from FEC transfer records but covers only crypto and AI spending.
* **Closest in sources:** PowerMap. It draws on FEC, Form 990, lobbying disclosures, FARA and USAspending, but publishes a proprietary influence score and accusatory framing.
* **Closest in licence and stance:** Opus Populi. It is AGPL and self-hostable, but early-stage and uses AI features.
* **Closest in provenance rigour:** OpenSanctions and the OpenGrants funder graph. Neither is a public influence atlas.
* **Multi-step tracing:** The tools found trace money one step (committee to committee, committee to vendor, or grantor to grantee). None was found to trace cited paths through several intermediaries without implying cause.
* **Grant-flow layer:** Several projects already publish grantor-to-grantee data from Form 990 filings. A Schedule I layer would be less distinctive than the combination of political and philanthropic money under one evidence model.
* **Sector context:** OpenSecrets reported laying off about a third of its staff in November 2024. Sunlight Foundation (2020) and OpenTheGovernment (2022) closed. This suggests an unfilled gap and also a sustainability risk. [Common Dreams](https://www.commondreams.org/news/opensecrets) · [The Bulwark](https://thebulwark.com/p/open-government-nonprofits-are-dying-off-just-when-needed-most).

### Classification

| Project | Area | Classification | Main difference from Ends & Means |
| --- | --- | --- | --- |
| Tech Influence Watch | Political money | Reference only | Crypto and AI only; curated network groupings |
| PowerMap | Political money | Reference only | Proprietary score and accusatory framing; provenance not verified |
| Opus Populi | Political money | Reference only; possible partner | Representative-centred, California-first, AI features, graph not built |
| ProPublica FEC Itemizer | Political money | Reference only | One-step committee views, no graph |
| Political Cash Flows | Political money | Reference only | Committee-to-vendor only |
| Center for Public Integrity Nonprofit Network | Nonprofit money | Reference only | 2016 tool; one grant step; current status not verified |
| Issue One, AI Money Watch | Political money | Reference only | Published analyses or single-group trackers |
| LobbyView | Lobbying | Possible data source, subject to a terms record | Lobbying to bills only; access needs a token |
| DIME | Political money | Reference only | Ideology scores, not tracing |
| Quorum, FiscalNote, Bloomberg Government | Political money | Reference only | Commercial tools for public-affairs professionals |
| Wesleyan Media Project, AdImpact | Political ads | Reference only | Ad tracking, not funding networks |
| DeepSeer, MARCO | Political money | Reference only | Thin documentation; DeepSeer may imply causation |
| OpenGrants funder graph | Grants | Possible data source, subject to a terms record | Grants only; no explorer or political money |
| philanthropy.org/990 | Grants | Reference only | Operator, licence and openness not verified |
| Candid Landscapes | Grants | Reference only | Proprietary data, code and classification |
| GivingTuesday 990 data | Grants | Possible data source, subject to a terms record | Infrastructure; machine-learning classifiers |
| Grantable GrantGraph | Grants | Reference only | Commercial fundraising product with AI scoring |
| AEI SOURCE | Grants | Reference only | Higher education only; LLM topic tags |
| Grantmakers.io, nonprofit-networks | Grants | Reference only | Search or library, no evidence model |
| 360Giving GrantNav | Grants (UK) | Reference only | UK voluntary publisher data |
| Follow Foreign Money | Nonprofit money | Reference only | Single-theme advocacy database |
| InfluenceWatch, SourceWatch, DeSmog | Influence profiles | Reference only | Editorial profiles with a stated orientation |
| Mapping AI | Influence profiles | Reference only | Hand-curated, single topic, records stances |
| US Gov Graph | Government structure | Reference only | Personnel and positions, no money; AI-driven |
| OpenSanctions and FollowTheMoney tools | Open-source tooling | Reference only for data; reusable code candidate | Compliance focus; data licence is non-commercial |
| OCCRP Aleph, OpenAleph, Aleph Pro | Open-source tooling | Reference only | Investigator workbench, not a public atlas |
| ICIJ Datashare, Offshore Leaks | Open-source tooling | Reference only | Document search; share-alike dataset |
| Beneficial Ownership Data Standard | Standard | Reference only; possible mapping target | Ownership statements only |
| Splink | Open-source tooling | Reference only; possible advisory component | Probabilistic matching |
| Integrity Watch EU and national sites | Lobbying (Europe) | Reference only | Lobbying registers only, no graph |
| LobbyFacts | Lobbying (EU) | Reference only | Register lookup, no graph |
| Investigative Journalism Foundation | Lobbying (Canada) | Reference only | Tabular journalism databases |
| Westminster Accounts | Political money (UK) | Reference only | 2023 journalism tool; current status not verified |
| InfluenceMap / LobbyMap | Corporate lobbying | Reference only | Assigns scores to company positions |
| MoneyTrail.AI | Corporate finance | Reference only | Commercial, runtime AI, corporate links |

### Political money and lobbying

* **Tech Influence Watch** (formerly Follow the Crypto). It tracks crypto and AI industry spending and groups committees into five "coordinated networks", built from FEC filings, transfer records and public reporting. Code is MIT. No path tracing, field-level citation or correction history was seen. [Networks](https://influence.citationneeded.news/2026/networks) · [Colophon](https://influence.citationneeded.news/about/colophon) · [Code](https://github.com/molly/follow-the-crypto).
* **PowerMap** (The Data Project). Its pages describe power maps, donor and PAC profiles, a money trail, a revolving-door view, a dark-money decoder and a billionaire influence index. Its methodology page and licence were **not verified**. [About](https://powermap-app.vercel.app/about).
* **Opus Populi.** AGPL-3.0 with a dual commercial licence. It uses FEC and California Cal-Access data. Its planned influence graph of donors, votes and conflicts is not built. It runs AI features locally. [Project](https://opuspopuli-landing.pages.dev/).
* **ProPublica FEC Itemizer.** Itemized FEC filings, including 2026 independent expenditures and per-committee transfer pages. [Itemizer](https://projects.propublica.org/itemizer).
* **Political Cash Flows.** Traces about 4.8 million committee operating expenditures to vendors for 2020–2024. Code is MIT. [Methodology](https://torythetortle.github.io/political-cash-flows/methodology).
* **Center for Public Integrity Nonprofit Network.** Launched in 2016 to trace grants between politically active nonprofits. It is the nearest earlier combination of Form 990 grants and political money. Current availability **not verified**. [Chronicle of Philanthropy](https://www.philanthropy.com/news/watchdog-nonprofit-unveils-database-to-trace-dark-money/).
* **Sunlight Foundation Influence Explorer.** Retired after the November 2016 election. Several Sunlight tools moved to ProPublica, OpenSecrets and Open States. Survival of the Influence Explorer code **not verified**. [Sunlight Labs update](https://sunlightfoundation.com/2016/11/01/sunlight-labs-update-nonprofits-step-up-to-preserve-tools-for-transparency/).
* **FollowTheMoney.org** merged into OpenSecrets in 2021 and supplies its state-level data. [Maryland Matters](https://marylandmatters.org/2021/06/03/2-nonprofits-that-track-money-in-politics-are-merging/).
* **Issue One** publishes analyses of super PACs funded by affiliated nonprofits. It offers no tracing tool. [July 2026 release](https://issueone.org/press/new-data-illuminates-how-secret-money-fuels-2026-midterms/).
* **AI Money Watch** (Demand Progress, June 2026) tracks one group's FEC-reported spending. [Announcement](https://www.demandprogress.org/new-website-tracks-ai-dark-money-campaign-spending).
* **LobbyView** (MIT). A package and API linking lobbying clients to bills. Licence **not verified**. [Documentation](https://lobbyview.readthedocs.io/en/latest/vignettes/journalist_vignette.html).
* **DIME** (Stanford). A contribution database used for ideology scores. Licence **not verified**. [DIME+](https://data.stanford.edu/dime-plus).
* **Quorum Campaign Finance.** A commercial PAC benchmarking product. [Quorum](https://www.quorum.us/blog/turning-political-giving-into-strategy-with-quorum-campaign-finance/).
* **Wesleyan Media Project and AdImpact.** Political-ad spending research and a commercial ad tracker. [Release](https://mediaproject.wesleyan.edu/release-061826/).
* **DeepSeer** claims to trace money from donors through PACs to votes on a timeline. **MARCO** shows a contribution graph from the FEC API. Both have thin documentation. [DeepSeer](https://moonligh7er.github.io/developer-site/portfolio-pieces/DeepSeer/blog/following-campaign-finance-money-flows) · [MARCO](https://marco-team.github.io/methodology).

### Nonprofit and grant flows

* **OpenGrants funder graph.** Funder and recipient pages built from 990-PF Part XV and Schedule I e-file XML, with filing identifiers, a methodology page and match-confidence tiers. Code is Apache-2.0. No separate data licence was found. [Site](https://funders.opengrants.io/) · [Code](https://github.com/egeria-corporation/funder-graph).
* **philanthropy.org/990.** Reports about 2.08 million organizations and 15.3 million grants, with source-stamped figures and an API. Operator, launch date and licence **not verified**. [Sources](https://philanthropy.org/990/sources).
* **Candid Landscapes.** A paid tool showing funding flows by subject, geography and population, using Candid's own classification. [Candid](https://candid.org/blogs/candid-landscapes-funding-flows/).
* **GivingTuesday 990 Data Infrastructure.** A data lake, curated 990 tables and an API. Its data-use licence was **not verified**. [Site](https://990data.givingtuesday.org/).
* **Grantable GrantGraph.** A commercial fundraising product mapping funders, shared grantees and board overlaps. A free funder file is offered under CC BY 4.0. [GrantGraph](https://grantable.co/grantgraph).
* **AEI SOURCE.** About 1.1 million foundation grants to US colleges from 2008 to 2025, each linked to its IRS filing, with LLM topic tags. [Announcement](https://cfau.aei.org/?p=867).
* **Grantmakers.io** offers open-source search of 990-PF grants. **nonprofit-networks** is an MIT Python library for traversing grant networks. [Grantmakers](https://www.github.com/grantmakers) · [nonprofit-networks](https://pypi.org/project/nonprofit-networks/).
* **360Giving GrantNav** (UK). Open grants data under CC BY 4.0, AGPL code. A model for a publish-and-reconcile standard. [About](https://grantnav.threesixtygiving.org/about).
* **Follow Foreign Money** (Americans for Public Trust, July 2026). Reports 523 groups and over $5 billion in foreign contributions to politically active nonprofits. Seen only through news coverage. [Just the News](https://justthenews.com/nation/states/center-square/new-database-tracks-over-5b-foreign-money-funding-american-politics).
* A Treasury press release on a Form 990 transparency initiative may affect future data supply. Not read. [FRASER](https://fraser.stlouisfed.org/title/press-releases-united-states-department-treasury-6111/treasury-announces-form-990-transparency-initiative-expose-hidden-funding-strengthen-oversight-724301).

### Influence profiles and power maps

* **InfluenceWatch** (Capital Research Center). An editorial wiki of groups and people, active in 2026. CRC states its own policy perspective. No content licence named. [About](https://www.influencewatch.org/about-us/).
* **SourceWatch** is the older counterpart from the other side of the spectrum. [PR Watch](https://www.prwatch.org/node/13310).
* **DeSmog** publishes six curated topical databases, including one on Canadian fossil-fuel lobbyists added in July 2026. [Databases](https://desmog.com/databases/).
* **Mapping AI.** About 1,800 people and organizations in US AI policy with stances and connections, seeded from interviews and news. [Marketplace](https://www.marketplace.org/story/2026/05/19/can-an-ai-map-help-people-track-and-participate-in-ai-policy).
* **US Gov Graph** (CivLab, September 2026). An AI-assisted map of 482 federal organisations and officeholders. [IBTimes](https://www.ibtimes.co.uk/civlab-ai-map-us-federal-government-1820471).
* **Influence Mapping group.** An earlier standards effort among LittleSis, Poderopedia, OpenCorporates and Open North that appears dormant. [About](https://influencemapping.github.io/about).

### Reusable open-source tooling

* **FollowTheMoney, nomenklatura, zavod and yente** (OpenSanctions, MIT). Entity schema, cross-source merging with lineage, ingestion pipeline and matching API. The strongest reuse candidate for the export format and ingestion patterns. Check the statement-level model against immutable assertion versions first. OpenSanctions data is CC BY-NC 4.0. [Open source](https://www.opensanctions.org/docs/opensource) · [Data licence](https://www.opensanctions.org/docs/commercial/exemption/).
* **OCCRP Aleph.** MIT, but its README marks it as sunsetting with maintenance ending 2025-12-31. OCCRP announced Aleph Pro as a rewrite. Whether Aleph Pro shipped and under what licence is **not verified**. [Aleph](https://github.com/alephdata/aleph/) · [Aleph Pro announcement](https://occrp.org/en/announcement/occrp-announces-a-new-chapter-for-its-investigative-data-platform-aleph-pro).
* **OpenAleph** (DARC). The maintained open-source fork of Aleph. Licence **not verified**. [Repository](https://github.com/openaleph/openaleph) · [DARC](https://darc.li/blog/2025/openaleph-commits-to-the-commons/).
* **ICIJ Datashare** (AGPL-3.0) is a document search engine. **Offshore Leaks** data is ODbL with CC BY-SA contents. [Datashare](https://github.com/ICIJ/datashare) · [Offshore Leaks](https://offshoreleaks.icij.org/pages/database).
* **Beneficial Ownership Data Standard v0.4.** A possible mapping target for ownership data. [Standard](https://standard.openownership.org/).
* **Splink** (MIT, v5.0.0, September 2026). Probabilistic record linkage. Usable only to suggest candidates for manual review, consistent with the deterministic method rule. [PyPI](https://pypi.org/project/splink).
* **Wikidata** (CC0). A possible identifier crosswalk, not a provenance store. [Licensing](https://www.wikidata.org/wiki/Wikidata:Licensing).
* **Linkurious** (acquired by Nuix) and **Neo4j with GraphAware** are commercial investigation products. [Nuix](https://linkurious.com/blog/nuix-signs-agreement-to-acquire-linkurious) · [Neo4j](https://neo4j.com/press-releases/neo4j-acquires-graphaware/).

### Outside the United States

* **Integrity Watch EU** (Transparency International EU). Lobby meetings, registered lobbyists and MEP side income from official EU sources, updated daily, data under ODbL. National versions in 17 countries. [About](https://integritywatch.eu/about).
* **LobbyFacts** (Corporate Europe Observatory and LobbyControl). EU Transparency Register history since 2012. AGPL code. Data licence **not verified**. [About](https://lobbyfacts.eu/about).
* **Investigative Journalism Foundation** (Canada). Lobbying registrations, communications, government funding to lobbyists and revolving-door databases. [Explore](https://theijf.org/explore-lobbying).
* **Westminster Accounts** (Sky News and Tortoise, 2023). MPs' interests, donations and outside earnings. Current status **not verified**. [Sky](https://skygroup.sky/article/westminster-accounts-sky-news-and-tortoise-media-launch-interactive-tool-to-help-the-public-better-understand-the-money-in-politics).
* **InfluenceMap / LobbyMap** scores companies' climate-policy lobbying. [LobbyMap](https://lobbymap.org).
* **MoneyTrail.AI** (2025) is a commercial discovery engine for corporate financial links that uses runtime AI. [Product Hunt](https://www.producthunt.com/products/moneytrail-ai?page=2).

### Updates to the five reviewed projects

* **OpenSecrets** reported layoffs of about a third of its staff in November 2024. It has not been reported closed. Its 2025 annual report was not read. [Common Dreams](https://www.commondreams.org/news/opensecrets).
* **LittleSis** returned bot protection again. Its privacy policy shows an update dated 2026-03-31. No other 2025–2026 change was found.
* No 2025–2026 change was found for ProPublica Nonprofit Explorer, USAspending or Open States.

### Not covered

Poderopedia, Documented, Conservative Transparency, Open990, CitizenAudit, IRSx, Who Funds You, openDemocracy, Open Spending, Global Witness, Transparency USA, Kumu, Graph Commons, Senzing, Sayari, Kharon, Zingg, Popolo and OpenCorporates' current terms were not examined or could not be confirmed.

## Use at the next source decision

Apply the [provisional source-selection criteria](source-selection.md) before choosing a third source. If a proposal would use an outside project’s data, identify the exact dataset and edition, primary evidence, required attribution, commercial and redistribution conditions, privacy constraints and correction mechanism. Obtain the founder-reviewed terms record before implementing the connector. A partner discussion would require separate authorization.
