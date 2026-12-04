# Civic ledger design inventory

The home and network redesign supplied the initial appearance slots. The tables identify the existing owner of each surface and the changes that extend the same system across the atlas.

## Routes and shared frame

| Route or surface | Already wired | Gap addressed |
| --- | --- | --- |
| Atlas home `/` | ResearchPage, metric strip, shared filters, ranked meters and graph | Shared panel surfaces, neutral rank and classification accents, shell contrast and search sizing. |
| Network `/network` | Boundary figures, drawing, graph key, traversal and trace controls | Featured trace follows the filter form immediately. Headline levels, amount link names and self-loop elbows corrected. |
| Search `/search` | Search and filter forms, registered results list and empty state | Paper search form, result panels, source chips and empty-state treatment. |
| Methodology `/methodology` | Reading column, metric definitions and records | Centered paper reading column with separated sections and inset method definitions. |
| Entity `/entity/[id]` | RecordProfile, entity ledger, evidence and graph | Header summarizes original-currency amounts by direction. The detailed ledger uses the same calculation and citation bindings. |
| Campaign `/campaign/[id]` | RecordProfile, campaign boundary ledger and graph | Header uses existing headline boundary figures. Full financial basis remains in the ledger below. |
| Evidence `/evidence/[id]` | Header, individual claim, review and transfer evidence | Record fields and their citation occupy one paper panel. Long claim titles and locators wrap. |
| Source `/source/[id]` | Version, attribution, filed attributes and locators | Shared field rows, cited panels, legible locator wrapping and version links. |
| Error boundary | StatusPage with functional retry | One consistently styled action, header band and shared footer. |
| Not found and unavailable edition | StatusPage with return or edition action | Link action uses the same contrast and control radius as buttons. |
| Layout and publication frame | Shared shell, synthetic banner, edition scope, credits, share and navigation | Palette-derived masthead and logo, responsive search, visible footer edition, hidden-but-readable citation editions. |
| Network JSON export `/api/v1/network` | Structured output | No visual surface. Export behavior is exercised by the production suite. |

## All registered UI regions

| Component or file | Already wired | Shared change or verified behavior |
| --- | --- | --- |
| AtlasShell, AtlasNavigation, DemonstrationBanner | Shell, nav and banner slots | Mode-specific masthead foregrounds and brand geometry. Lime remains reserved for the banner, mark and traced path. |
| ResearchPage | Header band and summary slot | Neutral, mode-derived illustration, wrapping header and reading-column paper. |
| RecordProfile | Both profile routes share layout, financial records and graph | Governed headline figures above full ledger and evidence panels. |
| StatusPage | One message and one applicable action | Edition and return links inherit the action palette. |
| PublishedDataFrame | Main region and credits footer | Shared layout fills short screens, too. |
| ResearchSection, BodyText, SupportingText | Typed headings and content | Paper section panels, neutral supporting text and no duplicate framing in inspector or trace. |
| RecordFields, RecordList | Existing field grid, lists, source markers and order methods | Fields include panel citation, results use paper rows and rank meters retain their data scale. |
| EmptyState, MetricGroup, MetricMethodLink, DiscoveryColumns | Status, figures, method links and responsive columns | Empty-state surface, semantic heading level in header or section, tabular figures and accessible methods. |
| CitedValue, SourceMarker, ResearchLink | Source, method and control pointers | Neutral classification chip, outlined source chip, paired hover colors and retained keyboard focus. |
| PublishedDataScope, PublishedDataVersion, EditionFormFields | Edition context and hidden form values | Edition remains accessible inside citations and visible in the footer and graph caption. |
| AtlasSearchForm, RelationshipFilterForm, PreservedFields (ResearchForms) | Shared Bootstrap controls and hidden scope | Responsive joined search, shared labels, overlap for filters directly following a header, unchanged GET inputs. |
| EntityAttributes, StatedObjectives, OfficialEventTimeline and BeneficiaryStatements (OutcomeEvidence) | Cited lists and research sections | Inherited paper panels and record rows; published wording retained. |
| MissingResearchRecord, AttributeSuppressionNotice (SuppressionNotice) | Shared status and suppression cues | Inherited status and evidence surfaces. |
| BoundaryFinancialMetrics, MetricDefinitionFields | Currency-group calculations and registered definitions | Accessible headline hierarchy, distinct definition panel, same underlying records. |
| NetworkBranchNavigation, NetworkDiscoveryControls, NetworkDepthNavigation, NetworkInspector | Registered neighborhood, scope, depth and inspection controls | Neutral selections, consistent sections, fields and form controls. |
| NetworkPathTrace, PublicChainSummary | Selected link styling and governed cited sentences | Featured chain before graph and navigation choices; visible payment amount included in accessible link name. |
| RelationshipGraph, RelationshipGraphDrawing, RelationshipGraphViewport | Dagre, registered SVG nodes, legend and zoom controls | Orthogonal parallel and self-transfer paths, focused slate node, funding and non-funding marks, mode-derived shadows, matching legend. |
| RelationshipTable, LastDocumented | Bounded table, timestamp and evidence | Paper table, exact amounts, neutral supporting text and evidence chips. |
| bootstrap.ts, graphSettings.ts | Bootstrap re-exports and bounded graph geometry | Existing dependencies and geometry owners retained. |

## Governance

The initial redesign registered these appearance slots. Profiles, records and status pages reuse the same owners.

| Surface | Appearance slots | Purpose |
| --- | --- | --- |
| Records and metrics | `evidenceClassification`, `headlineFigures`, `recordMeasure` | Distinguish the evidence class, group headline amounts and compare ranked scores. |
| Network key | `graphAnchorNode`, `graphLegend`, `graphLegendFocus`, `graphLegendFunding`, `graphLegendOther`, `graphLegendPath` | Match the marks on the drawing to the key. |
| Path tracing | `networkPathFeatured`, `networkPathPanel`, `pathFlow`, `pathStep`, `pathNode`, `pathEdge`, `pathEdgeMeta`, `pathControls` | Show a traced chain above the graph and keep its evidence and controls together. |

Both palette maps own masthead text, muted navigation, action text, shadow ink and focus-node fill/label. The band motif and graph shadow derive from the active map. The existing panel and control radius tokens also configure Bootstrap. The `headline` option on MetricGroup selects a level-two heading in the page header. The UI checker rejects raw hex, encoded hex, literal rgba and non-token shape declarations outside the palette maps. Its fixture tests retain unused-slot and option enforcement.

The design changes add no route-local styling or copy. The campaign and entity calculation tests target the detailed ledger because totals now also appear in the header. The entity test checks that the highlighted amount matches the ledger before following the underlying records. Mobile tap checks use the device capability across both color modes. The directed-edge test checks the coordinates of every segment, including the self-transfer.

## Network navigation

The official fixture exposed a five-second navigation timeout when two readers opened a ranked network or followed Explore connections. The registered totals query independently evaluated its transfer basis for the reconciliation flag and source lookup. Materializing those basis rows once reduced execution on the same anchor from 2,373 ms to 266 ms under the public reader role. Five comparisons against the original query returned identical rows in both directions, including reconciliation flags and source IDs, for official and demonstration anchors, a filtered boundary and an empty boundary. The browser navigation assertions and their time limits remain intact.

## Production-build verification

| Check | Result |
| --- | --- |
| `npm run check:ui` | Passed. Resolved 537 UI pointers and 40 metric and ordering definitions. |
| `make test-ui` and `make test-computation` | Passed 23 UI tests and 2 computation tests, including theme policy and graph geometry. |
| `npm run build` | Production compilation, TypeScript and route generation passed. |
| `.local/python/bin/python -m scripts.check_http` with the native review environment | Passed all 152 Playwright cases across 1440 × 900 and 390 × 844 in light and dark. The public reader ran 36 cases, demonstration reader 112 and unavailable database 4. The HTTP runs also verified reconciliation, suppression, release, merge, split and withdrawal. |
| Visual review | Reviewed viewport and full-page captures for 14 route states in all four configurations. Zero axe violations, zero horizontal overflow and zero diagonal connector segments across 88 rendered connectors. In all four traced views the chain appeared directly after the filters. |

Reader path exercised on the production build: open a ranked network, choose a trace, inspect an amount and follow its evidence to the source locator. From an entity or campaign profile, open the detailed ledger's underlying records and compare them with the headline figure.
