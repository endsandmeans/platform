# Evidence, discovery and accounting

The [provisional source-selection criteria](source-selection.md) explain why federal committee filings and nonprofit filing-index entries enter the local collection and which reporting gaps remain. Compare activity only within a stated source, period and boundary. Fewer published relationships can reflect narrower disclosure or sampling.

The FEC and IRS counts below describe the historical import into private storage. The dedicated local sample reader may inspect these official records under [prepared terms](data-sources.md). The real-data public API and export remain closed. The synthetic reader remains available for investigation and verification.

The nineteen principles in [§6 of the specification](spec.md#6-foundational-project-principles) govern every dataset and the platform itself. Discovery uses published records in the selected dataset. No organization, donor, cause or topic receives preferential inclusion or placement. A filing, a financial transfer and an analytical hypothesis express different claims.

The same sourcing, admission, challenge, staleness and ranking rules apply throughout an election cycle. Proximity to an election does not alter the evidence threshold, trigger a special display or change a candidate’s position. The project’s pre-launch gate includes qualified advice on candidate publication and the implications of any later charitable status.

## Computation boundary

The [versioned method registry](../governance/computation.json) identifies reproducible parsing, matching, SQL, graph and statistical methods and their owners. The same source snapshot and method version must produce the same facts, matches, classifications and summaries. The application and ingestion use deterministic methods. Generative models, learned embeddings and trained classifiers are outside the product boundary. OCR has a separate decision trigger. AI assistance is permitted in software development, testing and documentation.

`make test-computation` checks declared and locked runtime dependencies, product network calls, connector imports and publisher destinations. Connector downloads validate the HTTPS publisher path at each redirect. The public web application has no model service dependency. The [provisional decision](decisions/2026-12-04-computation-boundary.md) records the alternatives and change trigger.

## Dates and reporting periods

Source, relationship, transfer, official event and boundary dates retain the precision in the record. A month appears as `2024-02`, a quarter as `2024-Q1` and a year as `2024`. The IRS index’s submission year describes the filing. Its tax-period field gives the ending month. The start of that period, calendar year and fiscal year remain unknown unless the source supplies them separately. A retrieval timestamp records collection and never substitutes for a filing or transaction date.

Date filters include an assertion when its effective interval overlaps the selected days. If a financial assertion omits the effective period, the eligible transfer’s booking period supplies the filter date. Ledger calculations use the booking period. Selecting one day within a reported quarter includes the whole transfer once. Amounts are never prorated. An unknown date remains visible with the all-dates setting and drops out of a bounded result. Reversed bounds return no records. Comparison bounds stay internal.

### Last documented and older records

Every relationship has a **Last documented** label. Use the publication date supplied by each admitted basis or supporting source, falling back to its filing date when publication is undated. Neither the time of retrieval nor the date of an activity, accounting period, challenge or review advances this label. A group with no dated support displays **Date unknown**. A single-source beneficiary statement or campaign declaration uses that source's date.

A year, quarter or month retains its stated precision. Two source periods can overlap. Show every dated source that could be the latest and disclose overlapping periods. The earliest possible latest date is the latest of the starts. The latest possible date is the latest of the ends. The resulting age is an interval in days when precision requires one. Unknown source dates cannot establish a newer date.

Policy v1 marks a relationship **Older record** only when its youngest possible age exceeds 730 days. If the threshold falls inside the possible age range, show **Age may exceed the threshold**. Label a future-dated source separately. A newer record can describe past activity. The date alone establishes no continuing relationship. Age is evaluated at the explicit comparison day (UTC by default), independently of the activity period used to filter results. The registered threshold lives in `core.relationship_age_policy`. Changing it requires a new policy version and changes the data stamp. [Reader contract](public-data-contract.md).

## Evidence and corrections

An assertion records a subject, predicate, object, classification, attribution, limitations, methodology version, source version and locator. Publication requires an accepted review for the current claim revision, two visible endpoints and applicable source display rights. A documented assertion requires a primary source. Additional citations can support or challenge it. Researchers must assess whether each record specifically supports control, coordination or intent. Shared directors, common donors and geography establish none of these claims by themselves.

Append a new assertion revision under the same claim key to correct or withdraw it. Only the highest revision can appear, including when that revision removes a claim from publication. Source versions and historical assertions remain in private tables. Published source pages link available versions. There is no external submission workflow. Contributors can propose a correction with a record identifier, version, locator and explanation through the repository. Send private material only through an agreed private channel.

A suppression removes the selected record family from the reader’s evidence, search, network, accounting and download queries. A withheld challenge removes the dependent claim from analysis. Releasing a suppression restores only otherwise eligible records. An optional public notice contains no private reason or subject details. [Suppression and release procedure](privacy.md#withholding-and-releasing-a-record).

### Claim wording

Each relationship type and attribute field has one versioned template in the [claim copy registry](../apps/web/ui/claim-templates.json). Relationship wording uses the visible organizations, source attribution, evidence class and any eligible transaction fields. The same rendered sentence is searchable, appears on the evidence page and travels with its version in a synthetic download. Earlier free-text extractions remain private. New assertions cannot supply a hand-written statement. A quotation remains the publisher’s exact words, including any text resembling a template token. The event timeline describes the issuing record. The beneficiary template quotes the specific attributed statement.

### Publication review

A review records the exact assertion, attribute or source-entry version, decision, basis, time and reviewer. A human decision names the reviewer in private storage. Automated reviews name an immutable rule and version. The latest decision on a revision controls eligibility. An unreviewed, held or rejected revision stays private. Replaying the same file cannot overwrite a subsequent review or restore an earlier revision. The evidence page shows the accepting rule, version, basis and decision time for automated reviews. Source rights and publication scope apply independently.

| Rule, version 1 | What the decision covers |
| --- | --- |
| `organization-register` | A sampled organization register or filing index matched the expected row type and identifier in a pinned archive. |
| `committee-transfer-match` | The bulk candidate matched its current filing and itemized disbursement. |
| `committee-transfer-retirement` | The claim left the checked release. Its successor is held. |
| `cited-attribute-extraction` | A single publisher field was mapped to a versioned attribute with its locator. |
| `typed-source-entry` | A specific objective, official event or beneficiary entry was found in a permitted source field. Its display also requires the field, issuer and attribution checks. |
| `explicit-campaign-declaration` | A declaration identifies a campaign and its primary source locator. |
| `synthetic-fixture` | A versioned fictional relationship was loaded from the demonstration fixture. |
| `legacy-review-state` | A migration preserved a previous immutable review flag. The recorded time is the backfill time. The original reviewer's identity and decision time are unknown. |

## Discovery

A network contains an anchor and entities reached by documented, unchallenged relationships within the selected depth, effective period, geographic role and category. A reader chooses incident relationship count or eligible transfer count to order anchors. Each qualifying record counts once at each distinct endpoint. Ties use the stable entity ID. The ranked list shows up to eight anchors and links each score to the exact contributing records. Depth changes the displayed neighborhood. The ranking measures direct records at the anchor. The homepage does not require any source to declare a campaign.

Campaigns require an explicit declaration from a permitted primary source, separate from the citations for membership. The declaration appears on the campaign profile. A shared donor, name, location or neighbor does not establish a campaign or imply coordination, control or intent. The unrestricted research explorer can also display other evidence classifications. Homepage links select documented-only exploration.

A network financial boundary consists of the displayed table's distinct endpoint IDs and its anchor. Transfers within the selected period and geographic/category scope can enter, leave or stay inside that boundary. Gross includes each touching transfer once. The ledger URL carries the exact member IDs, scope and currency. Identical campaign-member and explicit-network boundaries yield the same totals. Directional totals count only known amounts and keep unknown amounts separate.

Each geographic association identifies its role and the version of the referenced place. A place has a stable ID, code system and code. A version records its name, type, parent, source, terms and any known validity dates. A later change of name or boundary creates another version. Unknown validity dates remain open. New filter links carry the stable ID and retain it across versions. An earlier name-based link still matches the name recorded on the corresponding association.

Geography attaches a role to a particular relationship. Filtering by activity, filing jurisdiction or funding origin asks different questions. Search covers published entity names and aliases, relationship wording and source identifiers, using case-insensitive literal substring matching. An exact official committee ID or EIN points to its organization when a published register or filing row supports that identifier. EIN searches accept the printed hyphen. An exact source item, filing or transaction identifier can match a source version or current relationship. Search orders official identifier matches first, then exact names, source keys and item matches, then substring matches. Ties use title, kind and record identity. Each page shows up to sixty records. Matching names never merge entity identities. The public methodology page lists actual import runs with scope and denominator.

## Entity attributes and historical names

A published identity requires reviewed name and type claims, each with a source version and field locator. The normalized identity keeps its stable ID. New source versions add claims. Earlier names remain searchable and link to the source that used them. The registration connectors extract names and identifiers from the committee master or filing index. Filing and registration titles combine the record type with its official identifier. Dates and amounts are outside this name-normalization rule.

For a single-valued field, the most recent source period takes precedence, followed by retrieval time, source version and claim revision. Withholding the leading revision hides the value. It never promotes an obsolete name. Other attributes require their own evidence and applicable field permissions. A mission quotation must also satisfy the objective rule below. Attribute URLs identify the entity, field, source version and locator reproducibly.

## Stated objectives

A profile can show the exact words in a permitted primary source or an assigned code with that publisher’s label and definition. Each item links to the entry in its source version. Search matches literal text, ignoring case. Financial links, shared names and nearby activities cannot generate an objective. “Not disclosed” requires the source’s explicit disclosure status. “Not collected” means this reader has no eligible objective evidence for the subject. A newer source version supersedes its predecessor even when the new field is missing. The current real samples contain no collected objective fields. The [provisional evidence rule](decisions/2026-12-04-objective-evidence.md) applies before any real objective import.

## Official events and beneficiaries

An event needs a publisher-reported day, month, quarter or year, recognized event type, named subject and a primary record from the issuing authority. Timelines list events from newest to oldest. A funding record and an event shown together establish timing only. No ranking combines transfers with events. A beneficiary statement needs both named endpoints and the publisher’s own words. Its source type remains visible. Superseded source entries can still be inspected at the original version. The local demonstration uses fictional issuers. No real outcome source has been selected. [Provisional event and beneficiary rule](decisions/2026-12-04-outcome-evidence.md).

## Financial accounting, version 1

A campaign boundary consists of current documented, unchallenged members. For each source transaction identity use its latest version and reviewed current, unchallenged financial assertion. A superseded entry never re-enters the calculation when its replacement is withheld. A transaction touching at least one member counts once in gross transfers. Outside-to-inside counts as external, inside-to-inside as internal, and inside-to-outside as outgoing. Date bounds select booking dates. Membership is the current boundary even for historical transaction dates.

Keep signed decimal amounts in their original reported currency. Sum each currency separately. Null amounts contribute to an unknown-amount count and do not increase a subtotal. An empty or entirely unknown subtotal stays null. Gross totals can include internal re-grants; they cannot identify the original source of particular dollars. The public reader now includes the verified FEC transfers below. Documented campaign membership and campaign totals remain synthetic examples in the current sample.

### Organization profiles

An organization’s transfer ledger uses its own stable entity ID. A transaction received from another entity is incoming. A transaction paid to another entity is outgoing. A transfer whose payer and payee are the same organization occupies its own group. Each current, documented and unchallenged transaction appears once per organization. Each direction and currency shows its signed known amount, transaction count and count of undisclosed amounts. A group containing only unknown amounts has no numeric sum. The profile shows a coverage message when the dataset contains no transfers for the organization.

A calculation link lists the supporting claims for that exact group. The claim identifies the ledger namespace, transaction key, publisher transaction identifier when available, booking date, category, original amount and source version. Adding the incoming and outgoing sides across the atlas counts transfers between different organizations twice.

## Publisher reconciliation

**Methods & coverage → Publisher checks** shows the result for each reader-visible receipt. Version 1 uses zero tolerance for integer counts and exact decimal amounts in the same currency. The archive check counts records independently in the pinned publisher file and compares them with the parser's consumed records. This control is a count of the publisher's rows. No separate issuer-certified archive summary was available for these files. The selected-record check compares eligible selected input records with persisted assertions or transfers. A registration or filing index contains no transaction amounts.

The FEC transfer connector compares persisted amounts with the exact disbursements on matched Schedule B items. It retains the publisher's whole-filing disbursement control privately for each filing that supplies it. A sample of one transaction class cannot reconcile the entire filing. “Not comparable” preserves the difference in population. “Unavailable” means the comparable input could not be verified. A run with matched controls and either condition has partial reconciliation. A discrepancy on any comparable control marks the run unreconciled.

Comparison results, input edition and contributing assertion IDs are recorded in the same local database transaction as the import. The command exits with an error after retaining a mismatch. Each affected organization, network or campaign total and its contributing ledger carry the warning. The page also identifies a reader-wide count risk. The synthetic download identifies affected assertions. Original publisher figures, filing numbers and historical comparisons stay private in this control system. Correcting a failed register import appends a new assessment. An identical replay reuses the same assessment. A superseded transfer release cannot reinstate itself. Review the failed comparison, source scope and parser before accepting a revised edition. [Source controls and current results](data-sources.md#publisher-control-results).

## Public FEC transfer sample

The 2017–2018 sample starts with outgoing 24G transactions in the FEC committee-to-committee bulk archive. Both endpoints must resolve to named committees in that cycle’s committee master. Require an electronic transaction ID, filing number, image locator, positive amount and in-cycle date. Exclude memo codes and free-text memo entries. Reject a filer/transaction identity repeated anywhere in the archive, including a reversal outside the candidate filter.

Rank the 9,367 eligible rows by SHA-256 of `FEC:` plus the FEC row ID. Reconcile the first 30 against the current filing chain, coverage dates and itemized Schedule B record. Match filing, image, transaction ID, payer, recipient and date. One sampled row lacked a unique matching item. The 30 candidates referenced 28 distinct filings. The 29 admitted transfers represent a partial sample. Thirteen admitted rows had cents absent from their whole-dollar bulk amounts. The public amounts come from the matched itemized records.

The FEC filing image and processed item have distinct links. Each assertion cites the precise item and the bulk row. A release stores its input hashes and coverage counts. If a reviewed release drops a previously published transfer, an unpublished successor revision retires it from current queries. Replaying an old release preserves the newer decision. Earlier source versions and monetary records remain intact. The filing date is the date the FEC received that report. The transfer date is the reported disbursement date.

## Exact organization identifiers

Two independently cited registration fields must contain the identical identifier in the same publisher namespace before a match becomes a candidate. The current namespaces are FEC committee ID and IRS EIN. The fictional register supplies a test namespace. Matching names and digit sequences across namespaces cannot create candidates. An explicit, recorded decision chooses the surviving organization and states the evidence. A merge changes discovery, profile links and accounting while preserving every original endpoint and field citation. A transfer between merged identities becomes a self-transfer and counts once. A split restores both profiles and their accounting. Withheld evidence or subjects cannot expose a redirect.

## Citing a published data version

Copy the data version beside the cited source or calculation. The footer and coverage section give the same identifier. It begins with `em1-` and identifies the reader's admitted release and methodology. A download takes its version from the same final query that rechecks every selected source. If an input is withdrawn during traversal, that query reads the newer publication state.

The database hashes the admitted import receipts, immutable source-version contents, source-specific review receipts, terms, active methodology, claim templates, geographic versions, authorized identity redirects and relevant suppression history. Replaying an identical import leaves the version stable. An operator can compare the identifier on a retained database snapshot with `SELECT * FROM api.data_version` under the corresponding reader role. The identifier does not grant access to withheld evidence or provide a historical lookup service.

## Ranking, counts and presentation order

Each quantitative label links to the specific metric edition used for that figure. The definition names its eligible records, formula, methodology and limitations. Ordered lists link to their ordering rule. An alphabetical directory and a publisher's entry order have no interpretation as rankings of influence. Use **Underlying records** to inspect the population behind a count or amount. The network download lists its ordering methods and versions.

The [metric registry](../apps/web/ui/metric-registry.json) owns the definitions. PostgreSQL preserves each installed edition and incorporates it into the data version. A change to the method requires an additional edition. An old definition can still be read by specifying its metric and version. Current contributing records belong to the currently installed edition and current data version.

The English research edition uses the `en-CA` locale and Gregorian UTC dates. Structured amounts keep the source's complete decimal precision and ISO currency code. No currency conversion or binary-floating-point rounding takes place in display. Counts use locale grouping. A year, quarter or month is displayed at that precision. The timestamp for a review or retrieval includes its time zone. Verbatim source text, codes and identifiers preserve their spelling. The synthetic JSON download keeps decimal strings and machine-readable periods.

## Sharing a view

The address bar and **Share this view** carry the reader’s data edition and the UTC day used to compare source ages. A network link also carries its anchor, depth, period, filters, expanded branches, inspected record and path selection when present. A calculation link retains its metric, currency and membership boundary. The scope belongs to the destination. A profile shows direct relationships across all recorded dates even when opened from a filtered network.

Opening a bare record address selects the available edition. When a shared edition is unavailable, the reader must explicitly open the available edition. Previously withdrawn content is never reconstructed from the link. The synthetic JSON download rejects an unavailable edition and includes only eligible records and eligible path identifiers. Its comparison day describes source ages. It does not freeze future publication or override a withdrawal.

The graph caption identifies the evidence classes, arrow conventions, displayed scope, period and data edition in the graph itself, including in print. The preview text is shared across records and never repeats a query, claim or name. Connections do not establish coordination, control or intent.

The printable graph caption states the evidence selection. Ranked discovery includes only documented, unchallenged records and names the anchor metric. A profile or unrestricted explorer admits all eligible evidence classes. Additional branches can reach two steps from the original anchor. The initial network depth and a directed record trace can reach three. The caption names admitted expansions. Breadcrumbs describe navigation in either direction. The reader can reopen a cited node without implying that money followed the breadcrumb. A saved trail must follow visible relationships or the reader reconstructs the shortest connected trail in displayed record order.

## Public layer specification

The following methods govern Addendum 3 implementation. The [checkpoint register](implementation-plan.md#addendum-3-public-layer) records which methods a reader can use.

| Method | Rule and evidence |
| --- | --- |
| Chain summaries | Use the public chain v1 templates on a selected synthetic path of two or more documented, unchallenged transfers. Read incoming paths in payment order. Cite names to their individual published attributes and amounts and reported starting periods to the transfer locator. Preserve decimal precision, original currency and period precision. Withhold the whole summary if any step lacks evidence. Link the method. Timing arithmetic about a dated official event carries the timing notice. |
| Focus comparison | Map publisher-assigned codes through a single versioned crosswalk, initially NTEE major groups. Report “same stated focus”, “different stated focus” or “no stated focus”. Missing or unmapped codes yield “no stated focus”. Names, quotes and descriptions never supply a category. |
| Base rate | Count documented transfers linking different stated focuses and divide by all documented transfers in the same edition and scope, including those lacking a code. Display scope and date. With fewer than five documented transfers, display “not enough records to compare”. Count each current, admitted transfer once regardless of amount or currency. Scope uses the relationship category, recorded period, place and place role. The displayed graph boundary does not restrict the edition-wide denominator. |
| Pass-through spending | One source supplied at least 80% of receipts. Filed independent expenditures within 0–60 days of a positive receipt from that source reached at least 50% of all receipts. The displayed percentage measures spending. Each expenditure counts once across overlapping windows. |
| Single-source committee | One source supplied at least 80% of the committee’s period receipts. |
| Pass-through spending | One source supplied at least 80% of period receipts and the intermediary reported independent expenditures of at least 50% of receipts within 60 days of receipt. |
| Multi-step chain | At least three documented steps connect the origin to an expenditure. Publish the applicable thresholds, matching case count, scope, edition and explainer with each label. |
| Funding tree | Follow outgoing documented transfers to a default depth of three, using the existing ledger’s currency and period boundaries. Show the share of recipient receipts and funder outflows. Resolve repeat nodes by reference, mark cycles, preserve undisclosed sources and allow expansion below the registered small-edge share. Pooled receipts establish concentration only. Attribution requires a documented earmark. |
| Mechanism explainers | Cite published guidance, legislation, rulings or established research for general reasons. Use synthetic examples. Each version has a review record. Legal review is required before public deployment. |

Shared views and exports of these features carry the edition, crosswalk and label versions and the base-rate scope.

The [v1 crosswalk](../governance/ntee-focus-v1.json) maps the leading letter of a three-character NTEE core code to its major group. Groups A through Y are named. Z, malformed codes and unassigned groups have no mapped focus. Missing or conflicting assignments yield “no stated focus”. Markers link each current reviewed assignment to its filing field. The calculation link lists the contributing transfers in the same edition and scope. The demo register uses fictional assignments. [IRS taxonomy reference](https://www.irs.gov/pub/irs-soi/eo-info.pdf)

## Explorer and disclosure methods

The [checkpoint register](implementation-plan.md#explorer-and-disclosure) identifies which methods are available. The organization strip uses documented attributes in identical payer and recipient rows, with one distribution per edition, scope, period and organization type. Publish population sizes, a minimum comparison threshold and the record and method for each value. Readers select individual attributes. Receipt shares apply at the named layer only.

The diagram uses transfer_diagram v1. Within each original currency, sort absolute known amounts of eligible current transfers in the edition and take the discrete one-third and two-thirds quantiles. A value at a boundary takes the lower line width. The three widths are 1.5, 3 and 5 drawing pixels. The signed amount stays on each line. An undisclosed amount has a separate hollow dashed line. An explicitly undisclosed payer has a filing-specific identity and cannot be matched across filings.

For each payer and currency, group lines strictly below a provisional 2% of gross outflow in the selected scope. An unknown amount in that denominator prevents grouping. Selecting a line, tracing it or opening the smaller-transfers control keeps its evidence accessible. The table lists every record individually. A transfer’s purpose and support or oppose indicator belong to that filing line. Show spending, disclosed receipts and the filing deadline with publisher and first-publication times. Historical comparisons exclude facts unavailable on the chosen day. Keyed exact matches support contributor counts; show both overlap and the overall prevalence of each shared vendor or other item.

Recent formation, later donor disclosure, single-source receipts and multi-step chains require versioned threshold methods. Watch feeds apply identical new-record triggers year-round and may report the time to an officially scheduled date in a reader-selected scope.

### Comparing organizations

Open an organization in search, its profile or the explorer to inspect the same ordered rows. Open a transfer to read both organizations side by side. Each reported value links to its source. Numeric comparisons retain the filed currency and use only eligible organizations with the same recorded type, jurisdiction, period and filters. A group with fewer than five known values shows the population count alone. At five or more, the dot gives the percentage of values at or below the selected value, including ties. The five accompanying figures give the minimum, discrete quartiles and maximum. Missing inputs stay unknown.

Each committee receipt share uses that recipient’s complete, nonnegative receipts in its original currency. Trace up to three steps and eight payers per recipient and currency in stable identifier order. All eligible receipts enter the denominator. A repeated committee ends that path. The layer count covers paths that reach an explicitly classified non-committee source. The timeline uses the dates on the filing or calendar and cites each entry.

### What was on file

Select a UTC comparison day on an organization profile. The current edition supplies both columns. For a historical amount, the eligible claim revision must have a publisher filing date and a first site publication within that day. A partial filing period qualifies after its last possible day. The current column shows the latest admissible version. A missing filing or release clock leaves the historical period incomplete. Current terms, review and withdrawal still apply to both columns. An absent receipt is an absence of evidence in the sample. An unknown amount leaves its currency total unknown.

Each new official import records the logical release time in the transaction that makes its newly eligible source facts available. The synthetic reader uses separate authored filing and release events. Earlier retrieval and review dates cannot reconstruct an unrecorded first publication. The source page shows the filing locator and both clocks for each eligible fact. The footer gives the latest exact filing day in the edition, with partial coverage stated. Later disclosures link back only if the later filing explicitly references the earlier spending line. The records show timing alone.

## Shared filing details and individual contributors

In the synthetic reader, open a committee or select a transfer between two committees. Shared filing details list the other committees with the same filed item during the selected period and the number the item serves across the edition. The number includes both endpoints. A shared item describes a filing match. Each individual contribution points to its filing line. Amounts are summed within the original currency. Both committees' overlap excludes contributors unique to either one, while each percentage uses all itemized individual contributions to its own committee. A zero denominator or a negative item produces an unknown share. The [privacy policy](privacy.md#explorer-disclosure-records) describes matching and its limits.

## Funding tree

Open a synthetic organization profile and select “Follow outgoing transfers”. Each branch is a documented payment. The recipient percentage divides that payment by all eligible receipts in the same original currency and filter scope, including itemized contributor filings. The sender percentage uses all eligible outgoing transfers. Both denominators use current, reviewed lines. Missing or signed amounts, unreconciled lines and zero denominators withhold the affected percentage. Open its ledger to inspect the inputs.

The tree compares each organization’s published focus codes with the origin using the existing crosswalk. The base rate still counts documented transfers between their actual endpoints. A quoted objective can describe an organization even when it has no comparable code. Activities use fields from the payment’s own filing. The timing and amount of an onward payment do not allocate pooled receipts.

Three steps are shown. Each organization has one entry at its shortest distance from the origin. Another edge points back to that entry and identifies a cycle when a return path exists. Unidentified payers appear on the recipient’s cited receipt lines. Payments below 2% of complete outgoing transfers collapse together and expand by keyboard. The branching lines and nested list share the same records and links on desktop and mobile. Above 100 filing lines the reader shows one step at a time in pages of 20. Continue from a recipient, narrow the period or open the complete outgoing ledger. Pagination preserves the original denominators.

## Documented mechanisms

Select a pattern label to read its calculation and a short explanation of the filings it describes. The methodology catalog also explains independent spending, transfers, donor disclosure, earmarking and activity codes. Each paragraph links to federal guidance or a versioned calculation. The edition preserves the text, source locators and editorial review date. Qualified legal review remains due before deployment.

Each badge opens the versioned method. The attribute table supplies the measured value, source locators and number of qualifying organizations in the same scope. Several currencies can qualify separately. One organization counts once per method. Shared links and network exports identify the label versions.

| Method | Provisional threshold and evidence |
| --- | --- |
| Formed within 30 days of first spending | The first recorded outgoing transfer falls between the filed formation day and 30 days later, inclusive. An earlier period filter cannot replace the first recorded transfer. A missing spending date prevents a first-day label. |
| Donors first disclosed after a scheduled election | The earliest exact publisher filing day for an identified donor falls at least one UTC day after the official election day. Eligible organizational and individual receipts both count. A same-day disclosure does not qualify. |
| Pass-through spending | One source supplied at least 80% of receipts. Filed independent expenditures within 0–60 days of a positive receipt from that source reached at least 50% of all receipts. The displayed percentage measures spending. Each expenditure counts once across overlapping windows. |
| Single-source committee | The largest eligible source supplied at least 80% of documented receipts in one original currency and selected period. The threshold uses exact decimals before rounding. Unknown amounts or funders, negative items and zero totals prevent a percentage. |
| Multi-step chain | Three dated payment steps pass through four distinct organizations in one currency and end in an expenditure carrying filed support or oppose. Tied dates are eligible. The example links establish a path, not the allocation of pooled money. |

Both sides of the spending comparison use the same scope and original currency. The synthetic register must explicitly code the line as an independent expenditure. A support or oppose indicator alone does not identify its type. Itemized individual contributions enter the receipts denominator. A filing date alone cannot start a receipt window. The calculation withholds the label for incomplete or signed eligible amounts, an unidentified funder or an undated qualifying payment. The cited timing gives no allocation of an earlier receipt.

The edition covers only collected records. The date of a filing cannot establish the reason for spending. Review these thresholds before public deployment.

## Reader-chosen filing subscriptions

Organization feeds include eligible filings and records involving the selected organization. Contest membership requires an explicit filing assignment in an admitted publisher record. A saved filter accepts category, geographic role, place identifier and date bounds, in the order set by the shared filter registry. Each item links to its source locator. Its organization strip identifies the comparison scope, method and label versions, day and edition.

Ten entries appear per page in descending update time with ties broken by source identifier and record key. The next link reaches older entries. Entry update time uses the recorded first site release when available and otherwise the retrieval time. A retrieval time cannot establish a first filing or first site release. All organizations and contests use the same order and publication rules.

The CLI builds organization and contest subscription files once for each published feed edition. The feed identifies the research edition and a separate digest of its export-eligible records. A changed source association can remove an organization from feeds even when its filing bytes are unchanged. Custom pages share a bounded memory cache. The reader checks the publication snapshot before honoring a conditional request. A withdrawal invalidates a previous ETag. During a rebuild, the reader returns HTTP 503 with a retry interval. Only the synthetic reader serves feeds. [Atom format](https://www.rfc-editor.org/rfc/rfc4287.html)

Filing items show publisher and first site publication clocks separately. An unknown release clock stays unknown. The displayed coverage day is the latest eligible exact filing day. For a scoped cash strip, the reader uses the same admitted transfer lines, validates all filing rights, and sums decimal amounts within the original currency. It uses the full comparison for a committee, a recorded peer jurisdiction, shared infrastructure or relevant chain evidence. The organization link and scoped evidence link open the records behind the displayed values.

## Contest spending

The synthetic race register supplies office, state, district, cycle and candidate identifiers. Outside spending uses the filed candidate identifier and support or oppose code. The reader sums distinct currently admitted lines in USD and compares the contest total with its control when available. It orders spenders by documented amount. The receipts trace separates each recipient and currency, stops at cycles and follows up to eight payers and three steps. It attributes no downstream payment to an original donor. Results come from a separate dated filing. Selecting a comparison day preserves the same contest content from the edition.

## Finding records from the public homepage

The demonstration uses two positive, dated payments in the same currency involving three distinct parties. The intermediate organization must receive a payment on or before its outgoing payment date. Choose its earliest eligible receipt by date and assertion ID. For each currency, take the 365 days ending on the latest eligible outgoing payment and show the two largest final payments. Break ties by final payment date, then assertion ID. The summaries omit pairs that lack a citation for a required token. An earlier receipt does not establish which funds paid for a later transaction.

Each pattern count counts distinct qualifying organizations across the visible edition. A single organization may appear under several rules. The ledger lists the organizations by stable ID and links their qualifying units to the original filings. Rules are ordered by descending count, then rule identifier. Sources, methods and data edition travel with the links. Published examples use synthetic filings. The public homepage, the research register and existing saved research views have independent entry points.
