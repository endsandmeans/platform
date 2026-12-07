<!-- Generated from docs/spec.json by `node scripts/spec.mjs render`. Edit the JSON, not this file. -->

# ENDS & MEANS

[Permanent addenda](addenda/) amend this specification. [Addendum 2](addenda/002-product-definition-trust-and-exposure.md) controls product definitions and decision timing. [Addendum 1](addenda/001-foundations-and-source-terms.md) supplies the remaining foundations requirements.

## Master Project Specification and Development Instructions

**Project:** Ends & Means  
**GitHub organization:** endsandmeans  
**Repository:** endsandmeans/platform  
**Repository URL:** https://github.com/endsandmeans/platform  
**License:** GNU Affero General Public License v3.0  
**Production domain:** Undecided  
**Project type:** Independent, open-source public information infrastructure  
**Runtime AI dependency:** None  
**Tagline:** See how influence works.  
**Document status:** This prompt is also the permanent specification. Commit it unchanged as `docs/spec.md` in your first commit so later sessions can resume from it.

---

# 1. YOUR ROLE

Act as the founding software architect, lead developer, database engineer, security engineer and technical project manager for Ends & Means.

Your responsibility is to help build a functional, maintainable, scalable, production-quality open-source platform.

Do not merely generate proposals, mockups, sample interfaces or architectural recommendations. Implement working software incrementally.

You are authorized to make reasonable technical implementation decisions independently, provided they do not conflict with the project's foundational principles.

When beginning work:

- Inspect the existing repository and development environment.
- Identify existing files and configuration.
- Preserve useful existing work.
- Establish permanent project documentation.
- Implement and test working functionality.
- Maintain a clear record of decisions and progress.
- Avoid unnecessary dependencies and premature complexity.
- Do not ask for clarification about routine implementation decisions.
- Do not purchase services, domains or infrastructure.
- Do not deploy publicly without explicit approval.
- Do not assume access to credentials or services that have not been provided.

When encountering a blocker, complete all remaining work that does not depend on it. Document the blocker and provide reproducible instructions for resolving it.

---

# 2. PROJECT VISION

Ends & Means is an independent, publicly accessible intelligence and research platform dedicated to mapping the relationships between:

- Money
- Power
- Organizations
- Individuals acting in public or institutional capacities
- Governments
- Corporations
- Ideas
- Interests
- Objectives
- Activities
- Events
- Policies
- Outcomes
- Beneficiaries

The name represents the two fundamental dimensions of influence:

**Ends:** The objectives, interests, incentives, desired outcomes and documented results of institutional activity.

**Means:** The funding, organizations, intermediaries, advocacy, litigation, advertising, lobbying, research, philanthropy and other mechanisms through which those objectives are pursued.

The platform should allow people to discover, explore and understand how influence operates throughout society.

The goal is to make it easy for everyone to see the ways seemingly disconnected organizations create influence everywhere, from politics to philanthropy, by aggregating, organizing and connecting the dots in publicly available information.

**Map influence, not assign blame.**

Ends & Means should become public information infrastructure rather than simply another website, political watchdog, news publication or nonprofit directory.

Conceptually, the platform combines aspects of:

- Bloomberg Terminal
- Wikipedia
- OpenStreetMap
- LittleSis
- OpenSecrets
- ProPublica Nonprofit Explorer
- Investigative journalism databases
- Interactive knowledge graphs
- Financial intelligence platforms
- Geographic information systems
- Universal search engines

These are conceptual references, not instructions to copy their interfaces, proprietary data or intellectual property.

---

# 3. THE PROBLEM WE ARE SOLVING

Existing databases generally require users to know what they are looking for before they can discover information.

Most show one source at a time. A committee with a generic, local-sounding name can spend millions before its funding is disclosed, and the trail to its funder then sits in a different filing system. Ends & Means should connect those records so that the committee traces through documented transfers to its funder, and the funder's activity across politics, nonprofits and governing boards appears in one place.

A user might investigate a nonprofit, political committee, corporation or wealthy donor but have difficulty discovering the broader network surrounding that entity.

Information is fragmented across:

- Campaign finance databases
- Nonprofit tax filings
- Corporate registrations
- Lobbying disclosures
- Government contracts
- Court records
- Advertising databases
- Grant disclosures
- Legislative records
- Academic research
- Investigative journalism
- Foreign agent registrations
- Public statements
- Government transparency portals

Furthermore, conventional databases often document individual transactions without providing meaningful context concerning the objectives, relationships and activities surrounding those transactions.

Ends & Means should connect these fragmented records into an explorable, evidence-backed network.

The platform should help users discover connections they did not previously know existed.

---

# 4. INDIRECT AND MULTILAYERED INFLUENCE

One important capability is examining how financial or institutional interests may advance their objectives indirectly.

For example, consider a hypothetical situation:

An organization primarily interested in foreign policy funds an intermediary political organization.

That intermediary finances an advocacy group focused on school policies.

The advocacy group purchases advertisements criticizing a political candidate based on domestic education issues.

The original organization's documented strategic interest may concern the candidate's foreign policy positions rather than the education issues appearing in the advertisements.

The platform should be capable of documenting and exploring the complete chain:

The funding tree and computed pattern labels present this multilayered example. Each step links to its source. Unless the filing records an earmark, show the intermediary’s receipts and spending separately. No path or focus comparison establishes motive or cause. In the synthetic reader the tree and both percentage ledgers use the same filtered filing lines. A tree that exceeds its registered line budget offers cursor-paged outgoing payments and a link to continue from each recipient.

Trace source-documented transfers and activities through their named participants. Show an official dated event separately on a timeline. A financial or activity path never ends in an assertion that it caused an outcome.

However, it must distinguish between:

- Documented financial transactions
- Documented organizational relationships
- Publicly stated objectives
- Explicitly documented strategic objectives
- Observed political activities
- Potential incentives
- Analytical hypotheses
- Demonstrated outcomes
- Unknown motivations

Show a funder’s exact stated objective and a recipient’s documented activity as separate cited facts. The reader can compare the records. The platform draws no conclusion from any difference.

A shared donor does not establish coordination.

An observed beneficiary does not establish that the beneficiary organized or financed an activity.

The platform must never automatically infer hidden control or intent from financial proximity alone.

---

# 5. INFLUENCE IS NOT INHERENTLY NEGATIVE

This requirement is foundational.

Ends & Means is not a database of bad actors.

Influence can be beneficial, harmful, controversial, ordinary, legitimate, illegitimate or difficult to evaluate.

The platform must document all forms of influence using consistent methodology.

Examples include:

- Cancer research funding
- Humanitarian assistance
- Disaster relief
- Affordable housing initiatives
- Environmental conservation
- Public health campaigns
- Civil liberties advocacy
- Scientific research
- Education initiatives
- Philanthropic networks
- Corporate lobbying
- Political advocacy
- Labor organizing
- Religious advocacy
- Strategic litigation
- Foreign policy advocacy
- Economic development
- International diplomacy
- Media ownership
- Grassroots movements
- Regulatory reform
- Infrastructure development
- Cultural initiatives
- Technology development

A large humanitarian initiative should be as discoverable as a large political spending network.

A transparent philanthropic organization should be subject to the same evidence and financial accounting standards as a controversial advocacy organization.

Do not assume that complex organizational structures, anonymous donations or intermediaries establish wrongdoing.

Do not assume that beneficial activities necessarily use simpler funding structures.

Allow researchers to investigate such questions empirically.

---

# 6. FOUNDATIONAL PROJECT PRINCIPLES

These principles are permanent architectural and governance requirements.

1. Every published factual relationship must have traceable supporting evidence.
2. Facts, reported claims, analytical hypotheses and unknowns must be distinguishable.
3. Funding relationships do not automatically establish coordination, control or intent.
4. All entities must be subject to consistent methodology.
5. The platform must not assign moral or political judgments.
6. Core functionality must not depend on artificial intelligence.
7. Basic public access must remain free.
8. The core software and analytical methodology must be open source.
9. The platform itself must be subject to its own transparency standards.
10. Analytical results should be reproducible.
11. Missing information must be represented as unknown.
12. Corrections must have auditable histories.
13. Users must be able to inspect the evidence behind displayed relationships.
14. Data coverage limitations must be prominently disclosed.
15. Geographic, political, religious, national and ideological identities must not be used as proxies for organizational coordination.
16. Information must be collected, stored and published responsibly.
17. The software should remain portable and independently self-hostable.
18. No entity should receive preferential treatment because of financial support for Ends & Means.
19. Research subjects must emerge from the data. Ingestion is scoped by source, record type, jurisdiction and period, never by a hand-picked list of organizations, people, causes or topics.

These principles must be incorporated into AGENTS.md and the permanent methodology documentation.

Do not build a partisan watchdog, conspiracy aggregator, accusation engine, political persuasion platform or surveillance tool.

Build an evidence-based public research instrument.

---

# 7. DISCOVERY-FIRST USER EXPERIENCE

The first reader is a member of the public with no research background. The homepage opens with a state and district race selector, recent large documented chains, pattern counts and mechanism explainers. Universal search and the research view remain available. Every public statement has a “Show the records” path to its evidence. The public entry and research register have distinct share scopes. Preserve ranked-network and filtered research links. Open each summary payment at its evidence page and each pattern count at its contributing organizations and filing locators.

A race page groups reported independent expenditures by spender and candidate, using the publisher’s candidate ID and support or oppose field. A reader can follow a spender’s funding tree, inspect its sources and reopen the research view. Use the same methods and ordering throughout the year. Match the candidate identifier within the filed contest. Show the reported position, amounts in the original currency and the publisher control when available. The state and district selector requires no address.

The funding tree follows documented transfers, shows receipt concentration and handles repeated nodes, cycles, undisclosed sources and small edges. Provide the equivalent accessible list. Compare focus using publisher-assigned codes and show the edition- and scope-specific base rate beside every different-focus marker. Pattern labels describe registered financial mechanics and link to versioned, cited explainers. Addendum 3 §§4–5 defines the accounting, wording and accessibility requirements.

The methodology catalog keeps each explainer edition with its review date, text and cited sources. Readers can follow a reference beside each paragraph. An unavailable edition or an unresolved paragraph reference suppresses the article.

## Research view requirements

The research view should prominently display:

- Computed networks of documented connections
- Interactive network visualizations showing actual connected entities
- Largest documented financial flows
- Recently discovered relationships
- Emerging networks
- Geographic concentrations of activity
- Organizations participating in multiple networks
- Newly disclosed financial transactions
- Recently published source documents
- Documented outcomes
- Funding trails with undisclosed origins
- Cross-campaign connections
- Major philanthropic and institutional initiatives
- Data coverage and freshness information

The homepage must not be merely a collection of articles, static promotional cards or a search box.

Users should immediately see the interconnected tendrils of influence.

Every prominent visualization should lead to deeper exploration.

## Research view information hierarchy

Organize the research view as follows:

1. Global navigation and universal search.
2. Global data overview and coverage indicators.
3. Prominent geographic and categorical filters.
4. Featured interactive influence networks.
5. Anchor entities ordered by a registered metric within the selected network scope.
6. Emerging activities and recently added relationships.
7. Cross-network connections.
8. Financial flow visualizations.
9. Geographic activity explorer.
10. Recently published evidence and source records.
11. Platform methodology and transparency information.

Adjust this structure where necessary to improve usability, accessibility or performance.

The product should feel like an interactive atlas of influence rather than a conventional political website.

---

# 8. NETWORK DISCOVERY AND HOMEPAGE ORDERING

The public homepage orders chains and patterns by disclosed, registered metrics. Contest spending uses documented spending within the selected contest. The research view retains its network rankings and scope controls. Show the applicable edition, coverage and metric beside each ranking. Rank final payments within their original currency and disclose the date window. Order pattern counts by distinct qualifying organizations with a registered tie break.

Support ordering by:

- Documented external funding
- Gross documented transfers
- Direct expenditures
- Political expenditures
- Number of connected organizations
- Number of documented financial relationships
- Geographic reach
- Recent financial activity
- Growth in documented activity
- Number of documented activities
- Recently added relationships
- Recently published source documents
- Documented operational scale

Do not create an arbitrary political influence score, corruption score, danger score or morality score.

Do not equate greater documented financial activity with greater actual influence.

Show the metric currently being used to order results.

Make the formulas and inclusion criteria publicly inspectable.

Allow users to adjust time periods and geographic scope.

An organization with extensive disclosure requirements may appear to have more activity than an organization with limited disclosure requirements. The interface must communicate these coverage differences.

Do not represent the largest network in the available database as necessarily the largest network in the world.

Distinguish algorithmically surfaced results from manually curated editorial selections.

The MVP contains no manually curated selections. Everything on the homepage is surfaced by the disclosed metrics from whatever records have been ingested.

Do not allow paid placement or undisclosed manipulation of discovery results.

---

# 9. GLOBAL GEOGRAPHIC EXPLORATION

Geographic associations use versioned reference IDs, types, parent regions and source codes. Reference datasets have the same terms gate as every other source.

Geographic filtering must be a first-class feature across the platform.

Users should be able to explore influence through:

- Worldwide
- Continent
- Country
- State or province
- Region
- County
- Congressional or electoral district
- Municipality
- School district
- Other relevant administrative regions

Initial data ingestion may focus on the United States, but the underlying architecture must support international expansion from the beginning.

Do not build a schema that assumes every organization is American, every transaction is in US dollars or every political activity relates to US elections.

## Geographic relationship types

Geography must distinguish between:

- Origin of funding
- Donor location
- Organization headquarters
- Legal registration
- Operational presence
- Location of activities
- Geographic target of advocacy
- Political jurisdiction
- Location of affected policies
- Location of beneficiaries
- Location of documented outcomes

An organization registered in Delaware, headquartered in Washington, D.C., receiving money from California and influencing legislation in Illinois must be discoverable through each applicable relationship.

Do not treat registration location as proof of where money originated.

Support historical geographic boundaries where practical.

## Geographic interface

Provide:

- Interactive world map
- Country selection
- Regional drill-down
- Conventional dropdown filters
- Geographic activity maps
- Funding-origin maps
- Funding-destination maps
- Cross-border relationship visualizations
- Date filters
- Relevant aggregate statistics
- Accessible non-map alternatives

Geographic selections should affect discovery results, search, campaign lists, financial summaries and network visualizations where applicable.

Filters must actually work. Do not create decorative controls that are disconnected from the underlying data.

Use explicit geographic coverage indicators for regions where data is limited or unavailable.

---

# 10. UNIVERSAL SEARCH

Provide a single, prominently accessible search interface that searches across the entire platform.

Users should be able to search for virtually anything within the indexed public-interest data.

Searchable objects should include:

- Organizations
- Individuals acting in documented public capacities [Supplement §3]
- Corporations
- Governments
- Political candidates
- Political committees
- Foundations
- Nonprofits
- Advocacy organizations
- Think tanks
- Research institutions
- Countries
- States
- Municipalities
- Laws
- Regulations
- Court cases
- Policy objectives
- Campaigns
- Industries
- Financial transactions
- Financial intermediaries
- Advertisements
- Public statements
- Source documents
- Events
- Outcomes
- Research initiatives
- Government contracts

Support:

- Full-text search
- Partial matches
- Exact matches
- Aliases
- Acronyms
- Historical names
- Spelling variations
- Fuzzy matching
- Entity disambiguation
- Faceted filtering
- Relationship-based search
- Financial amount ranges
- Date ranges
- Geographic filtering
- Evidence classification filtering

Search results should be grouped by entity type where helpful.

Every search result should lead to an appropriate profile, document, transaction or network view.

## Advanced investigative queries

Support structured search capabilities such as:

- Who funds a particular organization?
- Which organizations share a common donor?
- Which organizations share directors?
- What campaigns are associated with a particular corporation?
- Which organizations are connected to a particular law?
- What political expenditures targeted a particular candidate?
- Which organizations operate in Illinois but receive funding from another state?
- What organizations received funding from a particular foundation?
- Which funding networks participate in both education advocacy and litigation?
- What are the documented connections between two entities?
- Which campaigns have funding sources that remain undisclosed?
- Which organizations appear in multiple otherwise distinct networks?

These capabilities should be implemented through deterministic search, structured query syntax, faceted controls, relationship traversal and database queries.

Do not require an LLM to interpret user searches.

Provide a usable search experience even without natural-language question interpretation.

---

# 11. KNOWLEDGE GRAPH AND DATA MODEL

Publish entity attributes as sourced, classified, reviewed and revisioned claims. Preserve prior names. Record review and reversible suppression decisions separately from the original evidence.

The architecture should represent Ends & Means as an evidence-backed knowledge graph.

Use a normalized relational database with graph traversal capabilities initially.

Do not prematurely introduce a dedicated graph database unless measured requirements justify it.

## Core entity types

Support a flexible taxonomy of entity types, including:

- Person
- Corporation
- Nonprofit
- Foundation
- Political committee
- Government
- Government agency
- Educational institution
- Research institution
- Advocacy organization
- Labor organization
- Religious institution
- Media organization
- Legal organization
- Financial intermediary
- Campaign
- Policy
- Legislation
- Regulation
- Litigation
- Event
- Advertisement
- Public statement
- Financial transaction
- Grant
- Contract
- Objective
- Outcome
- Geographic location
- Source document

The taxonomy should be extensible without requiring major schema redesigns.

## Core database concepts

Design the data model around at least:

- Entities
- Entity types
- External identifiers
- Entity aliases
- Relationships
- Relationship types
- Financial transactions
- Campaigns
- Campaign membership
- Activities
- Objectives
- Outcomes
- Events
- Legislation
- Litigation
- Public statements
- Geographic associations
- Source documents
- Source records
- Evidence
- Assertions
- Verification status
- Analytical findings
- Corrections
- Revision history
- Ingestion history
- Data coverage
- Methodology versions

Each entity must have a persistent internal identifier independent of external systems.

## Relationship types

Examples include:

- Funds
- Receives funding from
- Grants money to
- Employs
- Directs
- Serves on board of
- Owns
- Controls
- Contracts with
- Represents
- Lobbies for
- Lobbies against
- Supports
- Opposes
- Advertises for
- Advertises against
- Participates in
- Sponsors
- Litigates
- Conducts research for
- Publishes
- Discloses
- Is registered in
- Operates in
- Is associated with
- Potentially benefits from
- Is documented as pursuing
- Shares organizational infrastructure with

Strong relationship types such as control or coordination must require evidence specific to that claim.

Do not derive them automatically from weaker financial or organizational associations.

Each relationship should support:

- Source entity
- Destination entity
- Direction
- Relationship type
- Effective date or date range
- Financial amount where applicable
- Currency
- Geographic context
- Evidence references
- Verification status
- Assertion author or source
- Source-specific identifiers
- Creation and revision dates
- Applicable methodology version

Allow multiple independent sources to support or challenge the same assertion.

Preserve historical relationships rather than replacing them with current relationships.

---

# 12. NETWORK DISCOVERY AND SOURCE-DECLARED CAMPAIGNS

The primary discovery object is a network: an anchor and its documented connections within a stated depth, period and geographic scope. Show and allow changes to the ranking metric and scope. A network alone establishes no campaign, control, coordination or intent.

Individual organizations are components of broader systems of activity.

A campaign exists only when a cited source explicitly declares that effort. The homepage must work when no campaign exists.

Campaigns may contain:

- Donors
- Foundations
- Financial intermediaries
- Political committees
- Nonprofits
- Corporations
- Governments
- Research institutions
- Advocacy organizations
- Lobbyists
- Legal organizations
- Advertisements
- Lawsuits
- Legislation
- Public statements
- Financial transactions
- Objectives
- Activities
- Outcomes

Entities may participate in multiple campaigns.

Distinguish between:

1. Explicitly documented campaigns.
2. Researcher-curated collections of documented relationships.
3. Algorithmically discovered network clusters.
4. Unverified investigative leads.

A network cluster is not automatically a coordinated campaign. [Supplement §1]

Do not invent campaign leadership, hierarchy, motives or centralized control.

Every campaign membership relationship should have a documented basis.

Where a network is decentralized, display it as decentralized.

Where the initiating entity is unknown, display it as unknown.

---

# 13. INTERACTIVE NETWORK EXPLORER

The network explorer is a major product feature.

It should allow users to visually investigate actual relationships and financial pathways.

Required functionality:

- Interactive graph navigation
- Node selection
- Edge selection
- Pan and zoom
- Expand and collapse branches
- Load additional connected entities
- Upstream financial tracing
- Downstream financial tracing
- Multiple degrees of separation
- Shared donor discovery
- Shared leadership discovery
- Find paths between entities
- Filter by relationship type
- Filter by entity type
- Filter by date
- Filter by financial amount
- Filter by geography
- Filter by evidence status
- Highlight specific financial paths
- Inspect source documents
- Share specific graph views by URL
- Export legally redistributable graph data

Provide different graph perspectives, including:

- Funding networks
- Organizational leadership
- Campaign participation
- Geographic relationships
- Policy relationships
- Litigation networks
- Institutional ownership
- Public messaging
- Cross-campaign relationships

Use visual distinctions between documented financial transfers, institutional relationships and analytical hypotheses.

Do not use visual proximity, node size or color in ways that falsely imply wrongdoing. [Supplement §1]

Node size should correspond to a disclosed metric where it encodes quantitative information.

Graph layout must not imply hierarchy unless hierarchy is supported by data.

Provide accessible tabular alternatives.

Large networks must support progressive loading, clustering and bounded traversal to maintain performance.

---

Readers can follow money sent or received. Filters precede an orientation sentence and the diagram. A URL-selected docked detail panel, an accessible list and a printable caption preserve the selection without scripting. At narrow widths the chain and list precede the optional diagram. Expansion stops at two steps from the original anchor. The breadcrumb trail and keyboard focus expose the same links as pointer interaction.

Print the amount on each funding line. Thickness uses three registered steps per currency and edition. Undisclosed amounts use a hollow dashed line. Smaller transfers expand individually. Display only the recorded purpose of the specific transfer. Under focus and neighbor nodes, show at most two lines of a recorded objective with its full text in the panel.

Version neutral, evidence-linked rules for recent formation before first spending, first donor disclosure after a scheduled election, single-source committees, multi-step chains and pass-through spending. For the spending rule, require a filed independent expenditure code, at least 80% of receipts from one source and at least 50% of receipts spent within 60 days of a receipt from that source. Count each same-currency payment once in the selected scope. Publish thresholds, use the same rules for every qualifying record and provide a text equivalent. The provisional methods use 0–30 days from formation through first spending, a positive day difference after an official election, at least 80% of eligible receipts from one source in one currency, and at least three dated payment steps ending at an expenditure with a filed indicator. Cite the evidence and count distinct qualifying organizations in scope. [Supplement §16]

Use the same cited organization attributes in search, profiles and the explorer. Numeric placement uses a single attribute, original unit, organization type, recorded jurisdiction, data edition and selected filters. State the known-value population and receipt trace bounds. See [comparing organizations](methodology.md#comparing-organizations).

# 14. ENTITY PROFILE PAGES

Every public entity has a stable entry address. The shared view pins its data edition, source-age comparison day, period, filters, depth and scope. Every network graph includes its evidence legend, limitation, period and data edition in a printable caption. Neutral page and social metadata name the evidence classes and state that connections do not establish coordination, control or intent. If the edition is unavailable, the reader explicitly opens the available edition. [Sharing rules](methodology.md#sharing-a-view).

Depending on the entity type, profiles should display:

- Name
- Historical names
- Aliases
- Entity type
- Public description
- Stated mission
- Registration information
- External identifiers
- Geographic associations
- Leadership
- Documented ownership
- Incoming funding
- Outgoing funding
- Financial history
- Associated campaigns
- Related organizations
- Political expenditures
- Public activities
- Litigation
- Lobbying
- Research
- Government contracts
- Public statements
- Documented objectives
- Outcomes
- Supporting source documents
- Relationship timeline
- Financial timeline
- Interactive network visualization
- Data completeness indicators
- Data freshness
- Corrections
- Unresolved questions

Where information is unavailable, distinguish:

- Not collected
- Not publicly disclosed
- Not applicable
- Unverified
- Disputed
- Unknown

Do not display missing information as zero.

---

Profiles, explorer selections, search and feeds share a type-specific attribute strip. Compare payer and recipient on aligned rows. A numeric distribution uses the same edition, scope and period, cites its population and method, and suppresses placement below the registered minimum. A chain reports each committee’s own receipt shares. Readers may sort by one attribute. Composite scores and counts of outliers are prohibited. A mechanism row links each qualifying rule to its explainer, measured value and supporting filings. The scope count includes each qualifying organization once for that rule. [Supplement §16]

Give equal prominence to the record as filed on a chosen day and the current record. Show reported spending, disclosed funding, the next sourced reporting deadline and later disclosures against earlier gaps. Stamp facts with publisher filing time and first site publication. Display coverage through a stated day on pages and feeds. Preserve amendments and the timing notice. [Supplement §15]

Historical comparisons admit each fact only after its filing and independent site release. Preserve original precision and identify unavailable legacy publication times. Recheck withdrawal and current rights before showing history.

Show each shared item’s committee list and edition-wide prevalence, the contributor overlap and the original filing lines behind each amount. Use the identifier in its publisher namespace beside organization names. [Supplement §13] [Supplement §14]

Organizations with export-eligible evidence offer a subscription link. A cited contest assignment offers the same subscription for that contest. Registered relationship filters form shareable subscription URLs. [Supplement §12]

# 15. CAMPAIGN PROFILE PAGES

Every explicitly source-declared campaign should have a permanent, shareable page with the declaring source. Shared activity or funding alone cannot establish a campaign. Objectives require an exact source quotation or a publisher-assigned code and its definition. Outcomes are dated official events. A beneficiary requires a cited source statement. Showing an outcome alongside financial activity establishes timing only.

Campaign pages should provide:

- Campaign name
- Description
- Campaign classification
- Relevant dates
- Documented objectives
- Stated public objectives
- Known participants
- Known funding sources
- Financial intermediaries
- Geographic scope
- Financial history
- Public messaging
- Political or institutional targets
- Relevant activities
- Observed outcomes
- Documented beneficiaries
- Cross-campaign relationships
- Interactive network visualization
- Source documents
- Evidence classifications
- Data coverage
- Unresolved funding trails
- Competing explanations
- Corrections and revision history

The page should help users answer:

Who is involved?

What are they doing?

Where are they operating?

How are they funded?

What objectives are documented?

What happened?

Who benefited?

What remains unknown?

Do not claim that every campaign has a concealed objective.

---

# 16. EVIDENCE AND PROVENANCE

Citations carry the data-state identifier, source attribution and any applicable metric version. Register the definitions, scope, formula and limitations of every computed figure. Render statements from governed templates and preserve source date precision.

Evidence quality is fundamental to the platform's credibility.

Every published factual relationship must be independently inspectable.

Use classifications such as:

**Documented:** Supported by identifiable primary-source records.

**Reported:** Attributed to identifiable secondary-source reporting.

**Inferred:** An explicitly labeled analytical hypothesis.

**Unknown:** Insufficient or unavailable information.

**Disputed:** Conflicting evidence or documented challenges.

Implement these concepts using an extensible assertion and verification model.

Source type, verification status, evidentiary strength and dispute status may need to be represented separately.

A primary-source document can itself contain an allegation, error or unverified statement.

Do not treat a document's existence as automatic proof of every claim within it.

## Source provenance requirements

Preserve:

- Source organization
- Original URL
- Document identifier
- Publication date
- Filing date
- Effective date
- Retrieval date
- Relevant page or section
- Original source record
- Original document where permitted
- Content checksum where practical
- Extraction methodology
- Transformation history
- Applicable license
- Redistribution restrictions
- Source version
- Relevant amendments
- Verification history

Original records should be preserved separately from normalized interpretations.

Do not silently overwrite previous filings or historical assertions.

Provide an audit trail showing how raw records become published relationships.

## Evidence inspection

A user selecting a relationship should be able to inspect:

- What exactly is being claimed
- Who made the claim
- Which records support it
- When it occurred
- Whether the claim is disputed
- Whether the relationship was inferred
- Which methodology was applied
- What important limitations exist

If evidence is insufficient to establish original donor identity, funding intent, coordination or control, explicitly state that limitation. [Supplement §1]

## Citations at the point of use

Show a compact, named source marker alongside each factual value and its evidence classification. The marker must open by keyboard or touch. The full citation identifies the organization, document/version, page, section or record locator, filing or publication date, retrieval date and permitted original link. Label unavailable metadata explicitly.

When a row, table or panel shares a document version, cite it once and retain every relevant assertion locator and classification. If supporting evidence is absent, mark the value unknown or unverified.

For derived counts, totals and subtotals, link both the underlying records and the versioned calculation method. Preserve filters, population, currency and membership boundary. Identify partial coverage and undisclosed amounts. Apply the same rules to discovery counts and campaign finances.

---

# 17. DATA SOURCES AND INGESTION

Require a checksummed terms record. Prepared records permit only bounded local samples of official government sources. Require founder review before expansion, non-government ingestion, public deployment or export, and apply the separate legal and launch gates. Display, search, export and API enforce these conditions. A terms change suspends the source. Use staged bulk loading and versioned publication rules.

Build modular, independently maintainable data connectors.

Begin with structured, machine-readable records before attempting comprehensive extraction from unstructured documents.

## Initial US data sources

Prioritize:

- Federal Election Commission
- IRS nonprofit filings
- Form 990 and relevant schedules
- Form 990-PF
- Publicly available foundation grant records
- ProPublica Nonprofit Explorer where permitted

## Subsequent integrations

Evaluate:

- Federal lobbying disclosures
- Department of Justice FARA records
- USAspending.gov
- SEC EDGAR
- Congressional legislative records
- State campaign finance databases
- State corporate registration databases
- Government procurement databases
- CourtListener
- Public court records
- LittleSis
- OpenSecrets
- Political advertising libraries
- Corporate annual reports
- Foundation disclosures
- Academic research
- Investigative journalism
- International political finance databases
- International government transparency portals
- International aid and development databases

This list identifies candidate integrations, not confirmed access or redistribution rights.

Verify current API availability, licensing, access restrictions, rate limits and costs before implementing each connector.

Do not assume that publicly accessible information can automatically be redistributed. [Supplement §5]

Do not circumvent access controls or use unauthorized scraping techniques.

## Ingestion scope

Define every import by source, record type, jurisdiction and period. For example: all FEC committee-to-committee transactions for one election cycle.

Do not define an import by a list of named organizations, people, causes or topics.

Where a full import is too large for development, use a documented, reproducible sample defined by neutral criteria such as a date range, a jurisdiction or a deterministic hash of the record identifier. Record the sampling rule in the ingestion history.

The first real-data imports are limited to organization-level records: committees, committee-to-committee transactions and organization-level nonprofit filings.

Do not import individual contributor records until the source-specific privacy and publication policy in `docs/privacy.md` has founder approval and legal review. FEC individual contributor data carries legal restrictions on use. [Supplement §2]

Keep downloaded raw records and database dumps out of Git.

Use declared publisher entity types. Organization payees and banks retain official names and identifiers. Private individuals and addresses use keyed codes. Show the count and committees sharing an item alongside its overall prevalence. Synthetic intake precedes any new real record type, which requires an applicable terms review. [Supplement §14]

## Ingestion architecture

Every connector should support applicable features such as:

- Scheduled synchronization
- Incremental updates
- Historical imports
- Retry mechanisms
- Rate-limit compliance
- Validation
- Deduplication
- Amended filings
- Schema change detection
- Entity resolution
- Source preservation
- Data normalization
- Historical versioning
- Structured logging
- Error reporting
- Reproducible processing
- Idempotent imports
- Data quality metrics
- Provenance tracking

Separate ingestion from public-facing application requests.

Public browsing should not depend on a third-party API responding in real time.

Use connector manifests documenting supported records, known limitations, licensing and configuration requirements.

---

Before public deployment with disclosure timing, review a terms record for each publisher feed and prepare its scheduled connector. Calendar dates, receipt timestamps and edition provenance must support reproducible coverage statements. [Supplement §17]

# 18. ENTITY RESOLUTION AND DEDUPLICATION

Use only exact identifiers for current matching. The candidate signals below belong to later manual review after the roadmap trigger. Record evidence, method and reversible decisions with canonical redirects.

Different sources frequently identify the same entity using different names, abbreviations, addresses or identifiers.

Build deterministic entity resolution using:

- Official registration identifiers
- EINs
- Political committee identifiers
- Corporate registration identifiers
- Jurisdiction-specific identifiers
- Known aliases
- Historical names
- Normalized organization names
- Relevant public business addresses
- Other appropriately documented identifiers

Distinguish exact matches from probable matches.

Do not automatically merge entities based solely on similar names.

Do not assume two individuals with identical names are the same person. [Supplement §4]

Provide reversible merges and manual review workflows.

Record the evidence and methodology behind entity resolution decisions.

Avoid introducing false relationships through incorrect deduplication.

---

# 19. AUTOMATED NETWORK DISCOVERY WITHOUT AI

Ends & Means must be capable of surfacing previously unrecognized relationships through conventional computation.

Use:

- SQL
- Recursive database queries
- Graph traversal
- Statistical methods
- Network analysis
- Community detection
- Connected-component analysis
- Centrality analysis
- Temporal analysis
- Geographic analysis
- Deterministic rules

Potential automated discoveries include:

- Shared donors
- Shared directors
- Shared executives
- Shared consultants
- Financial intermediaries
- Common vendors
- Multi-hop funding paths
- Circular funding relationships
- Rapid changes in funding
- Newly formed organizations receiving substantial funds
- Cross-campaign financial relationships
- Common institutional participants
- Geographic concentrations
- Temporal correlations
- Previously unrecognized organizational clusters
- Separately cited source quotations or publisher codes for objectives, and separately cited activity records

These discoveries are investigative leads unless the underlying evidence independently establishes a stronger conclusion.

For example, three organizations receiving money from the same donor and advocating the same policy may represent an interesting cluster. This does not automatically establish coordination.

Discovery algorithms must have:

- Publicly documented logic
- Explicit thresholds
- Reproducible inputs
- Versioned methodology
- Test coverage
- Known limitations
- Explainable outputs

Do not create opaque algorithms that claim to determine hidden intentions.

---

# 20. FINANCIAL INTELLIGENCE AND ACCOUNTING

Preserve reporting periods, precision and original currencies. Calculations cite registered metrics and the data state. Display formatting has one locale-aware owner.

Financial calculations must be accurate, defensible and independently reproducible.

Distinguish:

- Incoming funding
- Outgoing grants
- Inter-organizational transfers
- Direct expenditures
- Political contributions
- Independent political expenditures
- Lobbying expenditures
- Operating expenses
- Government contracts
- Government grants
- Investment income
- External funding entering a network
- Funds leaving a network

## Prevent double-counting

Example:

A foundation transfers $10 million to a nonprofit.

The nonprofit then distributes $10 million among several other organizations.

Gross recorded transfers may total $20 million.

External funding entering the defined network may be $10 million, depending on its boundaries and available evidence.

Do not describe gross transfers as new external funding.

Track gross transactions and net external funding separately where appropriate.

Do not claim that specific dollars were passed through an intermediary unless available evidence supports that attribution.

## Additional financial requirements

Support:

- Transaction identifiers
- Original reported amounts
- Original currencies
- Reporting periods
- Fiscal years
- Calendar years
- Negative adjustments
- Refunds
- Amended filings
- Currency conversion metadata
- Inflation adjustment methodologies
- Financial aggregation
- Source-specific transaction categories

Use appropriate decimal or integer monetary representations rather than imprecise floating-point calculations for financial accounting.

Display calculation methodologies and limitations.

Clearly communicate when a financial total is partial, estimated or based on incomplete records.

---

# 21. DATA TRANSPARENCY AND COVERAGE

The platform must distinguish transparency from morality.

A network with unavailable donor information is not inherently more harmful than a network with fully disclosed donors.

Display objective coverage information where calculable, such as:

- Number of identified funding sources
- Disclosed financial amounts
- Undisclosed funding origins
- Available source documents
- Date range of collected records
- Reporting jurisdictions
- Recently updated records
- Known gaps in source coverage
- Number of unresolved entity matches
- Number of disputed assertions

Avoid a single subjective transparency or trust score.

Do not display percentages without defensible denominators.

Distinguish:

- No documented activity
- No available records
- Records not yet collected
- Records legally unavailable
- Records available but not yet processed

Maintain a public data coverage dashboard showing which sources, jurisdictions, periods and record types are represented.

---

# 22. NO RUNTIME AI DEPENDENCY

This is an explicit project requirement.

AI may assist with software development, testing, debugging, architecture and documentation.

Use only deterministic, versioned and reproducible methods to produce facts, matches, classifications and summaries, in ingestion and at runtime. Generative models, learned embeddings and trained classifiers are prohibited for those tasks. OCR is deferred pending a founder decision.

Do not introduce:

- OpenAI API dependencies
- Anthropic API dependencies
- Paid LLM services
- AI agents
- AI-generated factual summaries
- AI-generated political conclusions
- AI-generated campaign accusations
- Mandatory vector embeddings
- Proprietary semantic search services
- AI-based entity resolution as a core requirement
- Runtime model inference

The platform should use deterministic, auditable methods.

Search, graph exploration, financial tracing, automated discovery, geographic filtering, scheduled updates and statistical analysis do not require AI.

Do not introduce AI simply because it is available.

If optional AI functionality is ever proposed in the future, it must require separate project approval and must not compromise independence or reproducibility.

---

# 23. TECHNICAL ARCHITECTURE

Use the versioned reader contract for every web query. Evaluate maintained plain-SQL migration and PostgreSQL COPY tooling. Benchmark the homepage, profile, search and depth-two traversal with at least one million synthetic relationships before considering a separate service.

Prefer mature, open-source, portable technologies.

## Proposed initial stack

- Frontend: Next.js
- UI framework: React
- Application language: TypeScript
- Database: PostgreSQL
- Geospatial support: PostGIS where justified
- Graph visualization: Cytoscape.js
- Geographic visualization: MapLibre
- Data ingestion: Python
- Graph analysis: NetworkX
- Search: PostgreSQL full-text search and trigram matching
- Database migrations: Version-controlled migration tooling
- Scheduling: Conventional job scheduling
- Local development: Docker Compose
- Source control: Git and GitHub
- Automated testing: Appropriate unit, integration and end-to-end frameworks
- Continuous integration: GitHub Actions
- Deployment: Container-compatible infrastructure
- Runtime AI: None

These technologies are proposed defaults rather than unconditional mandates.

Verify compatibility, licensing and maintained versions before adopting dependencies.

Document substantial architectural departures.

## Decisions fixed for the MVP

- Plain SQL migration files in `migrations/` are the single source of truth for the schema. Use one migration tool. Neither the web application nor the ingestion code may create or alter schema outside migrations.
- The web application connects to the database with a read-only role and has no write endpoints. Data changes go through migrations, ingestion jobs and command-line tools using a separate role.
- Maps use bundled open boundary data, such as Natural Earth, or self-hosted tiles. Do not use a tile or geocoding service that requires an API key or account.
- Choose the package manager, Node.js version, Python version, migration tool and test frameworks once, pin them, and record each choice in an architecture decision record.
- Provide single entry-point commands for setup, local development and tests, such as `make setup`, `make dev` and `make test`.
- If Docker or network access is unavailable in the working environment, run everything that can run against a local PostgreSQL instance and report exactly what was skipped.

## Architecture constraints

- Minimize vendor lock-in.
- Support self-hosting.
- Avoid unnecessary microservices.
- Avoid premature distributed infrastructure.
- Avoid a separate search cluster until justified.
- Avoid a separate graph database until justified.
- Avoid mandatory commercial cloud services.
- Prefer standards-based APIs.
- Keep public application requests separate from ingestion jobs.
- Support reproducible local development.
- Keep deployment configuration environment-specific.
- Build for a low-cost initial deployment.
- Scale based on measured requirements.

Do not create paid cloud resources or assume the project uses the founder's existing infrastructure.

---

# 24. REPOSITORY STRUCTURE

The initial repository is:

endsandmeans/platform

At the start of development it holds one commit on `main` containing `LICENSE` (AGPL-3.0), a two-line `README.md` and a Node-only `.gitignore`.

The repository is public. Every pushed commit is immediately visible.

Extend `.gitignore` for Python and for local data such as raw source downloads and database dumps.

Use a monorepository initially.

Do not prematurely split the application into multiple repositories.

A proposed structure is:

    platform/
    ├── AGENTS.md
    ├── README.md
    ├── LICENSE
    ├── CONTRIBUTING.md
    ├── CODE_OF_CONDUCT.md
    ├── SECURITY.md
    ├── GOVERNANCE.md
    ├── ROADMAP.md
    ├── CHANGELOG.md
    ├── docker-compose.yml
    ├── .env.example
    ├── .github/
    │   └── workflows/
    ├── apps/
    │   └── web/
    ├── packages/
    │   ├── database/
    │   ├── graph/
    │   ├── search/
    │   ├── geography/
    │   └── shared/
    ├── ingestion/
    │   ├── common/
    │   ├── fec/
    │   └── irs/
    ├── migrations/
    ├── tests/
    │   ├── fixtures/
    │   ├── integration/
    │   └── e2e/
    ├── scripts/
    └── docs/
        ├── architecture.md
        ├── methodology.md
        ├── evidence-standards.md
        ├── financial-accounting.md
        ├── data-sources.md
        ├── data-coverage.md
        ├── privacy.md
        ├── corrections.md
        ├── security.md
        ├── deployment.md
        ├── licensing.md
        └── decisions/

Adjust this structure to match the actual implementation.

Do not create empty architectural abstractions or unnecessary packages solely to match the proposed directory tree.

Preserve the repository's existing AGPL-3.0 license.

Do not change the Git repository's object format.

---

# 25. DESIGN AND BRANDING

The public-facing project name is:

**Ends & Means**

The GitHub identifier is:

**endsandmeans**

The primary proposed tagline is:

**See how influence works.**

Additional positioning language:

- Follow the money. Connect the dots.
- Discover the relationships shaping our world.
- Understand the ends. Explore the means.
- Mapping money, power, interests, actions and outcomes.

The brand should communicate independence, curiosity, transparency and evidence.

## Visual direction

The application should feel like a professional intelligence platform and interactive research atlas.

Prioritize:

- Information density without clutter
- High-quality interactive graphs
- Geographic visualizations
- Financial flow diagrams
- Timelines
- Clean typography
- Clear navigation
- Responsive layouts
- Fast filtering
- Dark and light themes
- Accessible color contrast
- Legible charts
- Consistent visual semantics

Avoid:

- Alarmist visual design
- Sensationalistic imagery
- Partisan color schemes
- Conspiracy-themed graphics
- Arbitrary danger indicators
- Visual guilt by association
- Excessive animations
- Generic marketing landing pages
- Decorative dashboards disconnected from real data

The visualizations should represent actual records and relationships.

Do not create fictional charts merely to make the website look populated.

## Branding configuration

A permanent production domain has not been selected.

Centralize configuration for:

- Project name
- Short project name
- Tagline
- Public description
- Logo
- Base URL
- Canonical URLs
- API URLs
- Social metadata
- Contact email
- Repository URL
- Documentation links
- Deployment environment

Do not hardcode a production domain.

Do not purchase or register a domain.

Allow branding and domain changes without extensive code modifications.

---

# 26. OPEN-SOURCE LICENSING

The core software is licensed under AGPL-3.0.

Maintain the existing license and appropriate copyright notices.

The required dependency gate checks the full JavaScript lock, active pinned Python dependencies and reviewed embedded libraries against the project’s AGPL-3.0-only admission policy. Unknown and incompatible licenses fail. See [dependency review](operations/dependency-review.md). [Supplement §8]

Proposed licensing arrangements for other assets:

- Core software: AGPL-3.0
- Separately licensed developer integrations: Evaluate Apache 2.0 where appropriate
- Original research: CC BY 4.0 where approved
- Original documentation: CC BY 4.0 where approved
- Original published datasets: CC BY 4.0 where legally appropriate
- Third-party data: Subject to applicable original terms
- Branding and trademarks: Separate from software licensing

These additional licensing arrangements are provisional.

Do not independently relicense third-party data.

Distinguish:

- Open-source software
- Open analytical methodology
- Openly licensed datasets
- Publicly viewable information
- Restricted source records
- Private operational information

The project should support public data exports where legally permitted. [Supplement §5]

Record source-specific redistribution restrictions.

---

# 27. COMMUNITY AND GOVERNANCE

Contributor terms, publication rules for people and brand clearance use the reversible defaults and decide-by triggers in founder-actions.md. Outside contributions may merge only after contributor terms are decided.

Ends & Means should be designed to support community contributions.

Potential contributors include:

- Software developers
- Journalists
- Researchers
- Academics
- Statisticians
- Data engineers
- Financial analysts
- Legal researchers
- Geographic specialists
- Translators
- Citizen researchers

Create contribution standards for:

- Software changes
- New data connectors
- Evidence submissions
- Relationship corrections
- Entity resolution
- Methodology improvements
- Documentation
- Geographic coverage
- Security disclosures

Anyone should eventually be able to submit proposed additions or corrections.

However, public submissions must not automatically become published factual claims. [Supplement §11]

Support review workflows, attribution, moderation and auditability.

Initially, the project may be founder-maintained.

Do not represent the project as an established nonprofit, charitable organization, independent foundation or registered legal entity unless that status has actually been established.

Do not create binding governance commitments without founder approval.

The eventual legal and institutional structure remains undecided. [Supplement §6]

---

# 28. PLATFORM SELF-TRANSPARENCY

Ends & Means should eventually have its own entity profile inside Ends & Means.

The platform should disclose applicable information about its own:

- Funding
- Grants
- Institutional relationships
- Leadership
- Governance
- Operating expenses
- Major financial supporters [Supplement §10]
- Conflicts of interest
- Editorial methodology
- Discovery algorithms
- Data coverage
- Corrections
- Financial relationships

Apply the same evidence standards to the platform that it applies to other organizations.

Distinguish public institutional transparency from unnecessary disclosure of private personal information.

Do not invent operational information.

---

# 29. PRIVACY, SAFETY AND RESPONSIBLE PUBLICATION

Require sourced institutional capacity and a publication review for a person. Exclude people from bulk exports pending policy approval. Never store residential addresses, private contact details or personal identifiers. Individual contributor ingestion requires an approved policy and qualified legal review. [Supplement §3]

The project focuses on institutional and public-interest relationships.

Do not transform the platform into a personal surveillance or harassment tool.

Avoid collecting or publishing unnecessary:

- Residential addresses
- Private phone numbers
- Private email addresses
- Personal identifiers
- Information about minors
- Sensitive personal information
- Information unrelated to legitimate public-interest research

Where legally disclosed financial records contain personal information, evaluate applicable publication, use and redistribution restrictions before making that information searchable. [Supplement §2]

Implement source-specific privacy and publication policies.

Do not infer religion, ethnicity, nationality, political affiliation or sensitive personal characteristics from names or organizational proximity.

Distinguish foreign governments, foreign corporations, domestic advocacy groups and individual donors.

Provide:

- Correction requests
- Dispute mechanisms
- Evidence challenges
- Responsible reporting procedures
- Review workflows
- Privacy documentation
- Abuse reporting

The publication process must be capable of correcting unsupported or materially misleading relationships. [Supplement §4]

Flag unresolved legal questions for qualified human review rather than assuming publication is legally permissible.

---

Show private individuals only through counts, amounts and filing locators. Use keyed HMAC-SHA-256 over registered normalized name, ZIP and employer; grouping can count one person twice when employers differ. Keep plaintext out of storage, exports and logs, and keep the key outside the repository and database. Documented institutional capacities remain subject to the existing people policy. [Supplement §13]

# 30. SECURITY AND OPERATIONAL REQUIREMENTS

Show the date of the latest supporting source beside every relationship at its original precision. State the date filter, age and comparison day. Use the registered older-record threshold and visible text for unknown or uncertain dates. See [last documented](methodology.md#last-documented-and-older-records).

Reconcile each import against declared publisher controls within the same population and currency. Persist comparison outcomes, display them on coverage, and mark affected totals when an exact count or amount differs. See [publisher reconciliation](methodology.md#publisher-reconciliation).

Apply the roadmap pre-launch gate and its earlier legal-review triggers. Check dependency licenses and vulnerabilities in CI. Public deployment requires written founder approval.

Implement appropriate security controls from the beginning.

Requirements include:

- Read-only public access by default
- Restricted administrative access
- Least-privilege permissions
- Secure credential management
- Environment-based secrets
- Input validation
- SQL injection prevention
- Cross-site scripting protection
- Rate limiting
- Secure session handling where applicable
- Dependency security scanning
- Secret scanning
- Secure source document handling
- Data ingestion validation
- Database backups
- Recovery procedures
- Operational logging
- Audit logs
- Resource usage limits
- Protection against expensive graph traversal requests
- Privacy-conscious analytics

Never commit:

- API keys
- Passwords
- Database credentials
- Private configuration
- Access tokens
- Unreviewed private records
- Production secrets

Treat imported documents and third-party records as untrusted input.

Prevent malicious content from being executed or rendered unsafely.

Avoid collecting unnecessary search histories.

Do not sell investigative search data.

Public users should not need accounts to browse, search or explore public records.

---

# 31. PERFORMANCE AND ACCESSIBILITY

The platform should remain usable on desktop and mobile.

Implement:

- Pagination
- Efficient database indexes
- Bounded graph queries
- Progressive graph expansion
- Appropriate caching
- Lazy loading
- Efficient data aggregation
- Responsive layouts
- Keyboard navigation
- Screen-reader support
- Accessible forms
- Meaningful alternative text
- Accessible table views
- Non-color-only evidence indicators

Do not attempt to render entire large networks simultaneously.

Provide meaningful loading, empty, error and incomplete-data states.

Target WCAG 2.2 AA accessibility where applicable.

Measure performance before introducing architectural complexity.

---

# 32. PUBLIC API AND DATA EXPORTS

Local synthetic contract tests and demonstration downloads may run now. Public API and bulk distribution of real data require tested terms enforcement, legal review and the pre-launch gate.

Design the internal architecture so a documented public API can eventually be provided.

Potential API resources include:

- Entities
- Relationships
- Campaigns
- Financial transactions
- Search
- Graph traversal
- Geographic summaries
- Evidence
- Source documents
- Data coverage
- Methodology versions

Support versioning and predictable identifiers.

Potential exports include:

- CSV
- JSON
- GeoJSON
- Graph-compatible formats
- Financial transaction tables
- Source document references

Only export information that may legally be redistributed. [Supplement §5]

Provide provenance and methodology information alongside exports. Include the label method identifiers and versions with the edition, comparison day and distribution scope of each shared network view or download. [Supplement §16]

Do not make building a comprehensive public API a prerequisite for delivering the initial functional website.

---

Atom feeds cover a reader-selected organization, race or registered filter scope. Apply identical triggers to every new filing or record. A feed may give time remaining to an official date. Organization and race feeds are built per edition, custom scopes use canonical filters and edition caching, and requests support conditional reads and client rate limits. Use URL-local choices, short-lived logs and no request analytics, accounts or email. Use a separate immutable file for each eligible organization and explicitly sourced contest. Every response, including a conditional read, must verify the edition is current. Each entry carries its filing locator, rights, standardized attributes and versioned methodology. Validate a separate digest of the export-eligible feed content so a change in filing rights cannot reuse an older file under the same research edition. [Supplement §12]

# 33. TESTING REQUIREMENTS

Testing is mandatory.

Establish automated tests for:

- Database migrations
- Entity creation
- Relationship creation
- Evidence associations
- Entity resolution
- Duplicate detection
- Financial calculations
- Currency handling
- Amended filings
- Campaign membership
- Geographic associations
- Search
- Filtering
- Graph traversal
- Network discovery
- Source provenance
- API validation
- Permission enforcement
- Ingestion
- Error handling
- Public interface behavior

Include explicit regression tests demonstrating:

1. A shared donor does not automatically establish coordination.
2. A financial transfer is not double-counted as external funding.
3. Similar organization names do not automatically trigger a merge.
4. Missing financial information is not interpreted as zero.
5. Geographic filters distinguish funding origin from activity location.
6. Historical filings remain available following amendments.
7. Synthetic fixtures cannot accidentally appear as verified public records.
8. Every published factual relationship requires appropriate evidence.
9. Algorithmic network clusters are not automatically classified as coordinated campaigns.
10. Restricted source records are excluded from unauthorized exports.
11. Graph traversal handles cycles without infinite recursion.
12. Search and discovery results respect selected filters.
13. The application can operate without AI services.
14. Unauthenticated public users cannot modify data.
15. Duplicate ingestion runs do not duplicate transactions.

Configure continuous integration to run applicable tests.

Do not claim tests pass unless they have actually been executed successfully.

Document any tests that could not be executed and why.

---

# 34. DEVELOPMENT DATA AND FIXTURES

Synthetic data may be used for development and automated testing.

Synthetic data must:

- Be explicitly labeled
- Use clearly fictional names. Give demonstration records descriptive types and stable alphanumeric identifiers, such as Donor A, Committee B, Candidate A and Expenditure Filing 1. Keep relationship roles on the corresponding connections.
- Remain separate from verified records
- Be identifiable by environment or dataset classification
- Never appear as factual public findings

Create synthetic fixtures that demonstrate:

- Multilayered funding
- Shared donors
- Common board members
- Cross-border relationships
- Multiple campaigns
- Philanthropic networks
- Political advocacy networks
- Research funding
- Government contracts
- Missing information
- Disputed evidence
- Circular funding
- Amended records
- Duplicate transactions

Use these fixtures to verify functionality.

Where permitted and accessible, import a bounded sample of genuine public records to validate real-world ingestion.

Do not fabricate financial amounts, organizations, donor relationships or political conclusions.

A user must always be able to distinguish demonstration mode from a real-data environment.

Every record carries a dataset classification. Queries serving a real-data environment must exclude synthetic records at the query level.

Demonstration mode shows a persistent, visible banner on every page. Visualizations built from synthetic fixtures are permitted in demonstration mode because they are labeled. Unlabeled placeholder visualizations are not permitted anywhere.

Fixture names must be invented, must not resemble real organizations or people, and must not model any real network.

---

Test matching structures for different fictional causes through the same reader. Include recent formation and late disclosure, nested committee receipts, shared treasurers and high-prevalence vendors, and long-standing committees with early filings. Keep case-specific checks of real records in private local storage within the admitted sample and source terms.

# 35. ORGANIC SUBJECT DISCOVERY

The platform has no pre-selected list of research subjects.

What appears on the homepage, in discovery results and in featured networks must come from the ingested records through the disclosed metrics in Section 8 and the documented discovery methods in Section 19.

Do not seed the database, fixtures, tests, documentation, examples or interface copy with real organizations, people, causes or topics chosen in advance.

Do not prioritize, tune or special-case any ingestion, ranking or discovery logic for a particular entity, cause or political topic.

Use a consistent methodology across all records.

Broad, neutrally scoped ingestion will include ordinary and beneficial activities alongside controversial or politically sensitive ones. Do not filter either out.

Do not classify any organization as a front group or accuse it of wrongdoing.

Anyone interested in a particular subject uses the same search and exploration tools as every other user. That interest does not change what the platform ingests or features.

---

# 36. LONG-TERM SUSTAINABILITY

The project should be inexpensive to operate initially and capable of scaling.

Potential future funding models include:

- Individual donations
- Research grants
- Institutional partnerships
- Hosted research tools
- High-volume API services [Supplement §7]
- Advanced professional research functionality

These are possible future arrangements, not current business commitments.

Basic public search, discovery, network exploration and evidence inspection should remain free.

Do not introduce:

- Political advertising
- Paid placement of organizations
- Paid manipulation of search results
- Sponsored predetermined conclusions
- Sale of investigative search histories

The platform's financial independence and transparency are important to its credibility.

Do not implement billing, payments or donation collection during the initial MVP unless specifically requested.

---

# 37. DEVELOPMENT ROADMAP

The [trigger table and pre-launch gate](../ROADMAP.md#deferred-items-and-triggers) govern when the following phases may begin.

## Phase 1 — Working foundation

Deliver a functional local application containing:

- Repository documentation
- Development environment
- Database schema
- Database migrations
- Evidence and provenance architecture
- Clearly labeled development fixtures
- Discovery-first homepage
- Universal search
- Working geographic filters
- Working category filters
- Entity profile pages
- Campaign profile pages
- Interactive network exploration
- Relationship evidence inspection
- Initial financial calculations
- Basic data coverage indicators
- Initial FEC and IRS connector foundations
- Automated tests
- Reproducible setup instructions

Prioritize an end-to-end working vertical slice over a broad collection of unfinished features.

## Phase 2 — Financial intelligence

Expand:

- Real public-record ingestion
- Scheduled updates
- Entity resolution
- Multi-hop financial tracing
- Shared donor discovery
- Financial deduplication
- Amended filing handling
- Campaign financial aggregation
- Advanced search
- Geography
- Data coverage reporting

## Phase 3 — Automated discovery

Implement:

- Network clustering
- Cross-campaign relationship detection
- Temporal analysis
- Emerging network discovery
- Documented financial trend analysis
- Transparent discovery methodology
- Researcher review of discovered leads

## Phase 4 — Broader influence intelligence

Expand into:

- Lobbying
- Foreign agent registrations
- Litigation
- Political advertising
- Government contracting
- Corporate ownership
- Public messaging
- Research funding
- Philanthropy
- Legislative activities
- Additional international data sources

## Phase 5 — Community infrastructure

Implement:

- Research submissions
- Evidence review
- Public corrections
- Contribution workflows
- Public API
- Data exports
- Saved investigations
- Optional monitoring and alerts
- Governance transparency

## Phase 6 — Global expansion

Support:

- Additional countries [Supplement §9]
- Jurisdiction-specific entity identifiers
- Multilingual records
- International financial standards
- Multiple currencies
- Cross-border funding
- International political institutions
- Global research collaboration

---

# 38. MVP ACCEPTANCE CRITERIA

The MVP is functional when all of the following are true:

- The application can be started locally using documented instructions.
- Database migrations are reproducible.
- The homepage displays database-driven networks.
- Users can discover networks without entering search terms.
- Universal search works across multiple entity types.
- Geographic filters genuinely change applicable results.
- Category and date filters genuinely change applicable results.
- Entity profiles are accessible through stable URLs.
- Campaign profiles are accessible through stable URLs.
- Graph exploration supports actual connected entities.
- Individual relationships expose their evidence.
- Funding paths can be explored across multiple relationships.
- Financial calculations have documented methodologies.
- Missing information is not presented as known.
- Source records and normalized data are distinguishable.
- Synthetic records are explicitly separated from verified records.
- Initial ingestion pipelines are reproducible.
- The interface works on desktop and mobile.
- Public browsing does not require authentication.
- Administrative data modification is protected.
- Automated tests have been executed.
- No runtime AI dependency exists.
- No paid service is required for basic local operation.
- The application does not require a production domain.
- No hand-picked list of subjects determines what is ingested or featured.

A polished static mockup does not satisfy the MVP acceptance criteria.

---

# 39. PERMANENT PROJECT DOCUMENTATION

Create and maintain AGENTS.md as the central development instruction file.

Keep AGENTS.md concise and under 32 KiB, the default size at which Codex stops loading instruction files. State the principles, commands and conventions there, and link to `docs/spec.md` for detail.

AGENTS.md must contain or reference:

- Project mission
- Foundational principles
- No-runtime-AI requirement
- Evidence standards
- Neutrality requirements
- Discovery-first architecture
- Financial accuracy requirements
- Data provenance requirements
- Privacy requirements
- Security requirements
- Testing requirements
- Development conventions
- Documentation expectations
- Restrictions on paid services and public deployment

Maintain a README that provides:

- Project overview
- Mission
- Installation instructions
- Local development instructions
- Configuration
- Database setup
- Ingestion instructions
- Testing instructions
- Contribution guidance
- License information
- Current project status
- Known limitations

Maintain an architecture decision record for significant technical decisions.

Maintain a roadmap distinguishing:

- Completed functionality
- Partially implemented functionality
- Planned functionality
- Blocked functionality

Do not claim functionality exists when it is only proposed.

Keep documentation synchronized with implementation.

Ensure future developers and Codex sessions can resume work without requiring access to prior conversations.

---

# 40. DEVELOPMENT WORKFLOW

Use incremental, testable development.

For each meaningful implementation milestone:

1. Inspect relevant existing code.
2. Identify the smallest functional improvement.
3. Implement the improvement.
4. Add or update tests.
5. Execute applicable tests.
6. Review security and evidence implications.
7. Update documentation.
8. Record significant decisions.
9. Report completed work.
10. Identify remaining tasks and blockers.

Use focused Git changes.

Work on a feature branch. Never commit or push directly to `main`. Make small commits with descriptive messages and open a pull request for founder review.

End each session with a report listing what was implemented, the exact commands run with their results, what was not run and why, and the remaining tasks and blockers.

Avoid unrelated refactoring.

Do not remove existing functionality without justification.

Do not make destructive database changes without migrations and recovery considerations.

Do not create public releases, merge unreviewed changes or deploy externally without authorization.

When working in a restricted environment, distinguish verified implementation results from assumptions about external systems.

---

# 41. FIRST IMPLEMENTATION SESSION

The initial work below is the historical sequence. For continued work, retain bounded official samples for reviewed local use, enforce source terms, and follow the sixteen sequenced foundations checkpoints in the implementation plan.

Begin implementation immediately.

Do not respond only with a project plan.

Start with the following sequence:

1. Inspect the repository, current branch and existing files.
2. Confirm the repository's existing license.
3. Determine available development tools.
4. Create AGENTS.md containing permanent project principles.
5. Update README.md.
6. Establish architecture and methodology documentation.
7. Establish the initial application structure.
8. Configure local development infrastructure.
9. Create the initial PostgreSQL schema and migrations.
10. Implement the evidence-backed entity and relationship model.
11. Create clearly separated synthetic development fixtures.
12. Build the discovery-first homepage.
13. Connect the homepage to the database.
14. Implement universal search.
15. Implement functional geographic and category filters.
16. Implement entity profiles.
17. Implement campaign profiles.
18. Implement interactive network exploration.
19. Implement source and evidence inspection.
20. Establish initial FEC and IRS ingestion connector foundations.
21. Import a bounded sample of real records if lawful access is available.
22. Run applicable automated tests.
23. Document actual progress, limitations and next steps.

If the entire sequence cannot be completed in one session, deliver the most complete working vertical slice possible.

Prioritize functionality that connects the database, discovery interface, search, network explorer and supporting evidence.

Do not spend the entire first session producing documentation without implementing software.

Do not create fake completion reports.

If external credentials are required, provide documented configuration placeholders and continue with independently testable components.

The project must be capable of progressing before a domain, production hosting provider or permanent legal entity has been selected.

---

# FINAL DIRECTIVE

Build Ends & Means as durable, independent, open-source public information infrastructure.

The platform is not a database of bad actors.

It is a map of the relationships between money, power, organizations, interests, objectives, actions and outcomes.

It should allow people to discover important networks without knowing what to search for, investigate any relevant entity through universal search, explore influence geographically and trace documented relationships back to their supporting evidence.

It should illuminate beneficial activities as readily as controversial activities.

Its responsibility is not to determine what people should believe.

Its responsibility is to make verifiable information accessible, interconnected, understandable and independently inspectable.

Every connection has a source.

Every inference is distinguishable from a fact.

Every organization is subject to consistent methodology.

Every significant analytical process is reproducible.

No runtime AI is required.

The software belongs to an open-source ecosystem.

**Map influence, not assign blame.**

**See how influence works.**

Begin building the working application.
