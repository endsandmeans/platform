# Entity introductions and graph labels

Base commit `4fb41ed`. The checkpoints cover the supplied design against the native demo, shared presentation and batched reader changes, then verification against the production build.

| Route or component | Change and governing rule |
| --- | --- |
| Atlas home, DiscoveryColumns and RecordList | Ranked anchors, directory entries and relationship participants share one objective batch. Names, classifications and source chips wrap with one gap. Directory type and provenance share the next row. |
| Network and NetworkInspector | The focus, selected node, relationship table and path nodes use objectives from the displayed members’ batch. Selection and branch controls retain their stable destinations. |
| NetworkPathTrace and PublicChainSummary | Each path node pairs its name and objective. Payment links and governed chain sentences retain their independent citations. |
| Search | Entity hits show their objective. Relationship hits identify each participant with a cited name and their own objective. Source-only results retain their source identity. |
| Methodology and MetricDefinitionFields | Entity and relationship ledger entries use the same introductions as search. Definition panels use equal borders. Explanatory sections retain the shared reading column. |
| Entity and campaign profiles, RecordProfile and BoundaryFinancialMetrics | The header and related entities share one batch. The profile’s detailed objective register filters to its own entity. Financial groups retain currency, direction and record links. |
| Evidence | The page identifies both endpoints before presenting each cited objective. Self-transfers show one participant introduction. The claim and transfer keep their separate source locators. |
| Source | A source-scoped directory identifies entities in its attributes, recorded events, beneficiary records and objective entries. Current entity summaries and that source edition’s objective entries come back in one objective query and render separately. |
| EntityAttributes, StatedObjectives, OfficialEventTimeline and BeneficiaryStatements | Source-version entries retain their publisher order, verbatim wording, anchors and citations. Source-level participant introductions sit together in the header. |
| RelationshipGraph, drawing and viewport | Transfer amounts sit above their evidence. Each edge reserves sufficient horizontal space for both lines. Zoom and counts share one toolbar row with the key below. Text keeps its native size on narrow screens. |
| RelationshipTable, RecordFields, MetricGroup and Citations | The relationship table places each name’s source beneath it. A positioned citation marker contains its visually hidden edition, including inside a scrollable table. Shared text and chip colors apply to profile fields and numeric groups. |
| ResearchPage, ResearchSection, BodyText, SupportingText, AtlasShell, AtlasNavigation and PublishedDataFrame | Shared lead panel, text contrast, even box borders, masthead placeholder and footer spacing apply across routes. |
| AtlasSearchForm, RelationshipFilterForm, PreservedFields, NetworkDepthNavigation, NetworkBranchNavigation and NetworkDiscoveryControls | Shared text and spacing tokens apply to existing controls. Native option labels, graph-node labels and branch actions keep short names. Inspection or the profile provides the cited objective. |
| LastDocumented, ResearchLink, MetricMethodLink, SourceMarker, CitedValue, PublishedDataScope, PublishedDataVersion and EditionFormFields | Existing controls and form fields preserve disclosure dates, method links, source locators and editions. Name citations wrap at the shared gap. The Bootstrap adapter continues to supply the underlying controls. |
| StatusPage, EmptyState, suppression, not-found and database error | Shared header, message, action, footer and contrast rules apply. These states have no entity to introduce. |
| Network JSON export | No visual surface. Existing reader, filter and citation contracts are verified through HTTP. |

## Ownership changes

| Pointer | Responsibility |
| --- | --- |
| `StatedPurpose`, `EntityPurposes` | Render a cited objective for one entity or a set of named participants. |
| `pageLead`, `entityPurposes`, `statedPurpose`, `statedPurposeLabel`, `statedPurposeEmpty`, `statedPurposeMore`, `recordDetail`, `recordTitleRow` | Bind header and list introductions, labels, empty state, additional count and wrapping chip row to the theme. |
| `copy.statedObjectiveLabel`, `copy.moreStatedObjectives` | Label the source statement and format the additional-record count. |
| `slot.graphAmountLabel`, `componentOptions.graphAmountLabel`, `graphLayout.labelLineOffset`, `labelCharacterWidth`, `amountCharacterWidth`, `labelPadding` | Size and position both lines in the versioned graph layout. |
| `--em-citation-gap`, `publicationVersion` | Shared chip spacing and container-owned edition spacing. The edition’s old margin utility and the path node’s pressed shadow were removed. |
| Existing directory, objective, search, ledger and claim queries | Directory scope and participant IDs flow through the published reader. The objective batch distinguishes source-edition entries from current summaries. The existing identifier, wording and accounting registries retain their meanings. |

No control, query or public wording pointer was added or removed. The registrations above extend the existing route and reader contracts. Compact graph nodes and native select options link or lead to the full introduction because those controls cannot contain independent source links.

The trace test counts payment citations in each edge’s metadata because path nodes now have their own objective citations. It also checks all three node introductions and measures connector intersections against the rendered SVG text. Search verifies the exact cited quotation before navigation. The homepage test measures the masthead placeholder on its translucent field in both color modes.

## Rendered contrast

Ratios use the rendered foreground and background, including the translucent search field. Normal text requires 4.5:1. The dark primary action has the least headroom. The light masthead placeholder measured 4.37:1 before the token change.

| Text and surface | Light | Dark |
| --- | ---: | ---: |
| Secondary text on page | 6.02:1 | 8.73:1 |
| Heading on card | 14.00:1 | 13.48:1 |
| Classification on tinted chip | 7.72:1 | 6.51:1 |
| Masthead navigation | 7.07:1 | 13.49:1 |
| Masthead search placeholder | 4.86:1 | 9.08:1 |
| Filter label | 8.49:1 | 7.55:1 |
| Primary action | 5.26:1 | 4.66:1 |

## Reader and layout checks

Before extending the supplied changes, the native demo returned quoted and coded objectives on the atlas and network. Both graphs rendered three amounts and cleared their connectors at all four widths.

The expanded trace exposed a bold label wider than its reserved space. Layout v3 reserves width for the longer of amount and evidence and uses that width when routing the connector. The table overflow on mobile came from the visually hidden edition escaping its citation marker. The marker now contains it. A source-scoped directory initially exceeded the official reader’s five-second statement timeout. Materializing its ID set once brought that query to 0.37 seconds on the same reader. The directory uses the existing published ordering method.

The native migration rejected an intermediate edit to a published metric definition. The existing directory query now owns the source-scoped lookup, and the metric registry matches the base commit. The initial development build also emitted React key warnings at the Bootstrap column in RelationshipFilterForm and the list item in RecordList. These warnings preceded the extension. Their cause was not established by the production tests. Inspect those two component boundaries if changing their child composition.

## Verification

| Check | Result |
| --- | --- |
| `npm run check:ui` | Resolved 551 UI pointers and 40 versioned metric and ordering definitions. Reader and public-wording checks passed. |
| `make test-ui` and `make test-computation` | 23 UI tests and 2 computation tests passed. |
| `npm run build` | Production compilation, TypeScript and route generation passed. |
| `make DB=native test-http` | All 152 production Playwright cases passed at 390 × 844 and 1440 × 900 in light and dark. The public reader ran 36, the demo reader 112 and the unavailable database 4. HTTP checks passed for citations, totals, ledgers, corrections, exports, suppression, merges, splits and withdrawals. The default Compose backend requires Docker, which is absent on this machine. |
| Screenshot and axe matrix | 15 states × four widths (390, 768, 1024, 1440) × light and dark. All 120 served the intended page. No axe violations, page overflow, visibly undersized text, graph label intersections, diagonal segments, toolbar wrapping errors or uneven borders in the sampled boxes. |
| Chip geometry | All nine home directory entries wrapped at the shared 6 px gap; each type began beneath its name. All 24 cited table names had a source on the following line, at each width in both modes. |

The local screenshot gallery is at `.scratch/design-objectives/screens/index.html`. Each of its 120 entries links to a viewport and full-page capture. Open the atlas, follow a ranked network, trace a transfer, inspect a participant’s stated objective and follow its source to the recorded field.
