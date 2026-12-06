# UI ownership

Use this index to identify the source of an interface change. The same controls serve the public and demonstration readers.

## Find an owner

Inspect an element or read its server-rendered HTML. Three attributes identify different owners. Run `npm run ui:where -- NAME` from the repository root to print the file and line. Run `npm run ui:where` to list the index.

| Pointer | What it controls | Example |
| --- | --- | --- |
| `data-control` | The action, submission field or navigation destination | `filter-geographic-role` maps the labeled select to the `role` query parameter. |
| `data-slot` | The Bootstrap spacing, sizing, typography or responsive layout on an element or enclosing region | `filterFieldColumn` controls the responsive column width for all filter fields. |
| `data-ui` | The reusable component or template that owns the region | `RelationshipFilterForm` controls field order, GET submission and retained network parameters. |

Controls repeated in multiple places keep the same action name. Use the enclosing component or form to distinguish instances. Record IDs remain in the destination URL. Changing a label does not change a pointer.

## Change map

| Change | Owner |
| --- | --- |
| Palette, light and dark theme, font families, Bootstrap configuration, graph color and viewport dimensions | [Theme](../apps/web/ui/theme.scss) |
| Spacing and layout slots, responsive columns, current navigation state, component variants | [Appearance slots and options](../apps/web/ui/appearance.ts) |
| Document landmarks, navigation, demonstration banner and footer | [AtlasShell](../apps/web/ui/templates/AtlasShell.tsx) |
| Page title, section label, description, summary and reading width | [ResearchPage](../apps/web/ui/templates/ResearchPage.tsx) |
| Unavailable record, database error and retry | [StatusPage](../apps/web/ui/templates/StatusPage.tsx) |
| Section headers, empty states, record lists and metrics | [Content primitives](../apps/web/ui/primitives/ResearchContent.tsx) |
| Search input, filter value, geographic role, date bounds or submit action | [Research forms](../apps/web/ui/patterns/ResearchForms.tsx) |
| Relationship columns, amount display and evidence links | [Relationship table](../apps/web/ui/patterns/RelationshipTable.tsx) |
| Network depth links | [Depth navigation](../apps/web/ui/patterns/NetworkDepthNavigation.tsx) |
| Graph layout, node sizing and zoom limits | [Graph settings](../apps/web/ui/patterns/graphSettings.ts) |
| Directed edges, labels and their allowed record destinations | [Graph renderer](../apps/web/ui/patterns/RelationshipGraph.tsx) |
| Pan, zoom controls and graph viewport | [Graph viewport](../apps/web/ui/patterns/RelationshipGraphViewport.tsx) |
| URL builders and preserved query fields | [Navigation](../apps/web/ui/navigation.ts) |
| Product name, tagline and description | [Brand](../apps/web/ui/brand.ts) |

React Bootstrap supplies form fields, buttons, responsive tables, alerts and containers. Bootstrap supplies its theme and utility scales. Native GET forms and hyperlinks retain keyboard and server-rendered navigation. Dagre places nodes and routes distinct assertions on the server. The registered visx drawing renders those coordinates with escaped React labels and named local links. React Zoom Pan Pinch handles viewport interaction. See the [Bootstrap components](https://react-bootstrap.github.io/), [visx components](https://airbnb.io/visx/) and [viewport library](https://github.com/BetterTyped/react-zoom-pan-pinch).

The network path’s public sentences are owned by [PublicChainSummary](../apps/web/ui/patterns/PublicChainSummary.tsx). Find their wording under `claim-template.public_chain_v1.transfer` and `claim-template.public_chain_v1.dated_transfer`. The `inspect-chain-token` control opens its cited record. The [public wording register](../governance/public-wording.json) names the copy surfaces checked by CI.

The [funding-tree pattern](../apps/web/ui/patterns/FundingTree.tsx) owns the nested list, cycle links and small-transfer disclosure. The named `fundingTree` slot controls its branching lines and spacing. The profile control `open-funding-tree` opens the versioned reader.

## Contribution contract

Route modules load records and compose registered templates, patterns and primitives. Define a new domain pattern only when existing components cannot express its behavior. Bind presentation to a named appearance slot. Put the behavior name and owning file in the [control registry](../apps/web/ui/control-owners.json) and register reusable regions in the [component registry](../apps/web/ui/component-owners.json).

Run `make test-ui` for the ownership check and component interaction tests. The check resolves TypeScript symbols and rejects route-local markup, unregistered components, local stylesheets, inline style overrides, hand-built form controls and broken ownership pointers. The HTTP suite checks the interactive elements it encounters against the same registry. Use `make test` for the full hosted check.

Browser accessibility and navigation checks run against the production build with each database reader.

## From a rendered value to its owner

| Pointer type | Example lookup | What changes there |
| --- | --- | --- |
| Component | `npm run ui:where -- RecordProfile` | Profile composition and evidence panels. Entity and campaign routes supply its typed data. |
| Control | `npm run ui:where -- filter-geographic-role` | The geographic-role select and its submitted field. |
| Layout slot | `npm run ui:where -- slot.filterFieldColumn` | The shared spacing and maintained grid option for filter fields. |
| Claim statement | `npm run ui:where -- claim-template.relationship.funds` | Versioned tokens in `apps/web/ui/claim-templates.json` govern relationship, attribute, declaration, objective, event and beneficiary statements. Setup installs the same version in the database for search, display and export. |
| Copy | `npm run ui:where -- copy.lastDocumented` | The label for a relationship’s latest supporting source date. Publisher text is attributed record data. |
| Query | `npm run ui:where -- getCampaignFinancialTotals` | The reader query for campaign totals. Its ledger reads the same SQL membership and transfer basis. |
| Citation | `npm run ui:where -- sourceCitation` | A source version and optional assertion locators. Use `calculationCitation` for the underlying ledger and versioned method. |

The adapter exports Next Link and React Bootstrap form controls, navigation, lists, stacks, cards, rows, columns, alerts, buttons and tables. Next Link preserves real anchor destinations and disables speculative prefetch. Project-owned primitives have these responsibilities:

- ResearchLink binds the maintained link to an action pointer. SourceMarker opens a full citation or calculation ledger. CitedValue pairs the marker with the value and its evidence class or uncertainty.
- ResearchSection, BodyText and SupportingText own semantic section headings and paragraphs. RecordFields and MetricGroup use native definition lists for label/value associations. RelationshipTable owns column headers and cell scope inside the maintained table. React Bootstrap has no equivalent domain semantics.
- RecordList and DiscoveryColumns compose maintained lists and responsive grids. AtlasShell and ResearchPage own document landmarks, headings and reading order. RecordProfile owns the campaign boundary and the placement of record evidence.
- RelationshipGraph links only to registered record destinations. Dagre owns placement and visx owns drawing. `LastDocumented` and `copy.documentationLabel` own visible age, uncertainty and older-record wording throughout the site. For geometry and zoom limits use pointers such as `graphLayout.nodeWidth`, `graphLayout.spacing.ranksep` and `graphZoom.maximum`. Its SVG and accessible table share record identities. See the [graph decision](decisions/2026-12-04-graph-renderer-license.md).

## Enforcement and review

`npm run check:ui` runs stock ESLint syntax and import restrictions, then resolves TypeScript symbols against the configured owners. It checks route composition, component/control ownership, query and citation registrations, and undefined or unused appearance slots. Owner files, vendor boundaries and adapter paths are in [the shared configuration](../ui-governance.config.mjs). Source identifiers belong to the reader projection. Aggregate audit links enumerate the contributing records in deterministic pages with the same filters and membership boundary. The database login permission check is infrastructure metadata.

Playwright runs the built site at 390 × 844 and 1440 × 900. It checks axe rules, horizontal overflow, keyboard forms, graph zoom, source locators, pagination and financial evidence. Human review still covers reading order and announcements with a screen reader, legibility of dense graphs, physical touch and pinch comfort, and whether an original document supports the interpretation attributed to it.

## Published page and citation version

Every research page uses `lib/publishedPage.tsx` to read the figures, attributions and release identifier from one read-only transaction. The named page frame owns the main content and footer together, including on client navigation. The citation primitive, footer and coverage section use the same version component. Locate it with `npm run ui:where -- component.PublishedDataVersion`. The page registry check rejects an unframed research route.

## Metric ownership

Use `npm run ui:where -- metric.gross_known` to find a definition and its implementation owners. `npm run ui:where -- metric.gross_known.labels.campaign` locates the current campaign label at its exact source line. The former `npm run ui:where -- financialMetricLabels.gross_known` command resolves to that same label. Earlier coverage labels and calculation descriptions also resolve to their current metric fields. `RecordList` requires an ordering method. Calculation citations carry the metric ID, edition and separate links to the contributing rows and the named definition. Reader-query aggregate and ordering expressions, along with application sorts and reductions, carry a `/* metric:... */` pointer immediately before the operation. `npm run check:ui` rejects a missing pointer, an unknown edition or an operation outside its registered owner. The PostgreSQL install rejects edits to published editions.

The `format` pointers locate the display of counts and decimals, currency, partial periods, UTC timestamps and numeric tokens inside governed statements. Use `npm run ui:where -- format.currency` to find the owner. Presentation components pass typed record values to that module. The checks reject local `Intl` and date/number formatting calls. Native date controls and API/URL fields retain canonical input values. Original publisher fields and quotations retain their exact text.

Shared research links resolve through the [ResearchLink primitive](../apps/web/ui/primitives/ResearchLink.tsx) and the [destination scope rules](../apps/web/ui/sharedView.ts). The publication frame owns the share control and the [graph viewport](../apps/web/ui/patterns/RelationshipGraphViewport.tsx) owns its printable caption.

## Design system

The `$em-light` and `$em-dark` maps in `apps/web/ui/theme.scss` define the same roles.

| Role | Tokens |
| --- | --- |
| Page, cards and header band | `--em-page`, `--em-paper`, `--em-band`, `--em-band-accent` |
| Slate text, links, masthead and current selection | `--em-ink`, `--em-muted`, `--em-blue`, `--em-masthead`, `--em-masthead-text`, `--em-masthead-muted`, `--em-focus-node`, `--em-focus-label` |
| Money, primary actions and their legible labels | `--em-funds`, `--em-funds-ink`, `--em-action`, `--em-action-text` |
| Traced path, logo mark and demonstration banner | `--em-path`, `--em-highlight`, `--em-highlight-ink`, `--em-notice-bg`, `--em-notice-ink` |

The header motif, shadows and Bootstrap overrides derive from those maps.

Use the shared `ResearchPage` header band, `ResearchSection` panel, `RecordFields`, `RecordList`, `MetricGroup`, citation primitives and forms. Bind layout to named slots in `ui/appearance.ts`, including `readingColumn`, `headlineFigures`, `filterForm`, `fieldsList` and `evidenceClassification`. Panels use `--em-radius` (6 px). Controls and chips use `--em-radius-sm` (4 px). A headline metric has a level-two heading. Ledger groups inside a titled section have level-three headings. Citation markers retain the edition for assistive technology. The graph caption and footer display it.

New pages compose registered components and queries. Add presentation to the shared owner and test the affected routes in both color modes and viewport sizes. The UI gate checks palette literals, shape tokens, component and control pointers, and unused slots and options.

Light text uses ink `#262C38` and muted `#454D5D`. Reserve slate `#485266` for the masthead, focus entity, node borders and light-mode path stroke. The dark path stroke uses lime. Keep rendered type at least 12 CSS pixels, including nested citations and graph labels. Preserve graph text size on narrow screens with a scrollable, zoomable viewport. Measure placeholder contrast against the composited search-field background.

Give boxes equal borders on all four sides. Use panel and control radius tokens. Row dividers and graph marks have separate roles. Give cited names one wrapping gap through `recordTitleRow` and `--em-citation-gap`. Directory entries put name and provenance on the first row, followed by type and its provenance. Table cells put the name’s source underneath. The enclosing layout owns footer edition spacing.

Use `StatedPurpose` wherever a record introduces an entity. Use `EntityPurposes` for multiple participants, deduplicated by canonical ID. Read all required IDs in one `getStatedObjectives` batch within the publication snapshot. Keep each source’s original edition entries for its locator links. Display the first reviewed objective as recorded, cite it, and show the additional count. Preserve the distinction between a recorded “Not disclosed” and “Not collected”. A purpose describes what the source records about that entity.

On the explorer the full caption moves to the on-demand reading guide and remains available in print. Native diagram and detail controls support a reader with scripting disabled. The `NetworkTrail` component owns the breadcrumb links and `selectionTrail` validates their adjacency. `RelationshipGraphDrawing` owns transient pointer and keyboard focus. The table keeps all displayed records while graph marks dim.

Every graph uses the registered two-column toolbar. Counts and their citation stack at left, zoom stays at right, and the key spans both columns. The drawing reserves two lines for a transfer’s amount and evidence, includes both in the accessible name and routes orthogonal connectors outside the label bounds. The geometry owner is `bounded-graph-layout` v3.

The diagram reads `getDiagramTransfers` for its registered per-currency width and filing-line fields. `SmallTransferGroup` owns expansion of low-share transfers. The published amount, relationship table, and inspected filing all retain an independent source link. `diagramObjective` owns the two-line node excerpt, its full text is the name link's accessible description. `graphLabelHitTarget` owns the clickable amount and evidence label area.

The watch feed uses the registered `WatchSubscriptions` pattern and the existing research link primitive. Its edition check runs through the v1 reader. [The feed index query registry](../governance/watch-index-v1.json) owns offline SQLite statements. The registered read-only adapter accepts only those statement names. [The shared serializer](../apps/web/lib/watchAtom.ts) uses the organization attribute registry, display formatters and mechanism definitions for both static and filtered feeds.

The methodology catalog, pattern definitions, chain summaries, focus comparisons and funding-tree links share the MechanismExplainers pattern. The versioned text, citation pointers and review date live in apps/web/ui/mechanism-explainers.json.
Use the pointer `explainer.editions.1.articles.earmarked_funds` to locate the article and `explainer.editions.1.sources.earmarks` to locate its publisher citation.

The race selector, contest sections and filed values use the RaceSelector, RacePage and ContestFilingFields patterns. Their wording pointer is `copy.racePage`. The published expenditure order and calculation use `metric.contest_spending`.
The race detail retains the filing ledger and its totals if an optional funding calculation reaches the reader deadline. The unavailable state uses the shared calculation, receipt trace and mechanism wording.

The public entry uses `PublicDiscovery` and the existing race selector, chain summary and explainer catalog. `copy.publicDiscovery` owns the versioned wording. `inspect-public-chain-payment` opens the exact assertion, `open-public-chain-records` opens the explorer, and `open-public-research-records` opens the research register. `open-public-pattern-records` opens the registered method and its `PatternLedger`. Both the count and its ledger use the same mechanism definitions.
