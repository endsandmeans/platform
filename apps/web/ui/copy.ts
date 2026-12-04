// Interface copy. Original record text stays attributed to its publisher.
export const copy = {
  sourceTermsScopeLabel: "Reviewed data scope",
  personalDataConditionsLabel: "Personal-data conditions",
  commercialUseConditionsLabel: "Commercial-use conditions",
  sourceRedistributionLabel: "Redistribution",
  sourceExportLabel: "Export",
  permittedWithinScope: "Permitted within the recorded scope",
  withheldByTerms: "Withheld under the source policy",
  requiredAttributionLabel: "Required source credit",
  publisherRecordsHeading: "Publisher record",
  publisherItemAction: "Open itemized record at the FEC",
  downloadNetworkRecords: "Download this network and its citations (JSON)",
  networkPathHeading: "Trace a path",
  networkPathTarget: "Trace from the focus entity to",
  networkPathDirection: "Relationships to follow",
  networkPathModes: {
    outgoing: "Outgoing relationships",
    incoming: "Incoming relationships",
    "outgoing-transfers": "Outgoing documented transfers",
    "incoming-transfers": "Incoming documented transfers",
  },
  traceNetworkPath: "Find path",
  clearNetworkPath: "Clear path",
  networkPathMethod:
    "Method v1. Find one shortest path of up to three steps in the filtered table. Assertion ID breaks ties. Transfer paths use current, documented and unchallenged transactions in their original currencies. A path cannot establish the origin of particular funds.",
  networkPathUnavailable:
    "No path in this direction appears in the current bounded view. Other records may exist outside it.",

  networkBranchesHeading: "Network branches",
  expandNetworkBranch: "Expand this entity’s connections",
  collapseNetworkBranch: (name: string) => "Collapse connections for " + name,
  moreNetworkNeighbors: (name: string) => "Load more connections for " + name,
  networkBranchPageLimit:
    "This branch reached its display limit. Narrow the filters to inspect other connections.",
  networkBranchViewLimit:
    "This view reached its branch or relationship limit. Collapse a branch or narrow the filters to explore more.",

  networkClaimStatement: "Claim",
  networkInspectorHeading: "Inspect this network",
  inspectNetworkRecordLabel: "Entity or relationship",
  chooseNetworkRecord: "Choose a record",
  inspectNetworkEntities: "Entities",
  inspectNetworkRelationships: "Relationships",
  networkEdgeLabel: (subject: string, relationship: string, object: string) =>
    subject + " · " + relationship + " · " + object,
  inspectNetworkAction: "Inspect record",
  openNetworkProfile: "Open full profile",
  openNetworkEvidence: "Open full evidence record",
  clearNetworkInspection: "Close inspection",
  networkSelectionOutsideView:
    "This record is outside the current network view.",

  metadataAtlasSuffix: " | Research atlas",
  discoverySection: "Discovery atlas",
  discoveryDescription:
    "Explore documented relationships and trace each connection to its source.",
  featuredNetworkHeading: "Network explorer",
  exploreNetworkAction: "Explore network",
  featuredNetworkScope:
    "The drawing shows up to 12 documented relationships around the highest-ranked anchor in the selected scope.",
  filteredNetworkEmpty: "No documented networks match this scope.",
  rankedNetworkAnchorsHeading: "Networks by anchor",
  geographicCode: (scheme: string, code: string) =>
    scheme + " · " + code + " · ",
  networkRankingLabel: "Order network anchors",
  networkRankLabels: {
    documented_links: "Documented relationships",
    documented_transfers: "Documented transfers",
  },
  networkRankDescription:
    "Each score counts distinct records directly touching its anchor. A connection alone does not establish coordination, control or intent.",
  networkScopeSummary: (
    metric: string,
    depth: number,
    period: string,
    place: string,
    role: string,
    category: string,
  ) =>
    metric +
    " · " +
    depth +
    (depth === 1 ? " degree" : " degrees") +
    " · " +
    period +
    " · " +
    place +
    " · " +
    role +
    " · " +
    category,
  networkPeriodRange: (from: string, to: string) => from + " to " + to,
  periodOpen: "open",
  allRecordedDates: "All recorded dates",
  allRecordedPlaces: "All recorded places",
  allGeographicRoles: "All geographic roles",
  allDocumentedRelationships: "All documented relationships",
  noRankedNetworks: "No anchor has a qualifying record in this scope.",
  networkRankScore: (score: number, metric: string) => metric + " · " + score,
  networkFinancialFlowsHeading:
    "Transfers across the displayed network boundary",
  networkFinancialBoundaryDescription:
    "The boundary contains the anchor and every endpoint in this filtered network table. Each eligible transfer touching that boundary counts once in its original currency. Incoming and outgoing include transfers that cross its edge.",
  networkFinancialMetricLabels: {
    gross_known: "Gross transfers",
    external_known: "Incoming external funding",
    internal_known: "Within the boundary",
    outgoing_known: "Leaving the boundary",
    unknown_amounts: "Records with unknown amounts",
  },
  noNetworkTransfers:
    "No eligible transfers touch this network boundary in the selected scope.",
  rankingMethodLink: "How results are ordered",
  relationshipRegisterHeading: "Relationship register",
  nextRelationshipsAction: "Next relationships",
  directoryHeading: "Entity directory",
  directoryDescription: "First 12 published names, alphabetically.",
  syntheticDirectoryScope: "Synthetic register.",
  publicDirectoryScope: "Coverage is limited to imported records.",
  directoryEmpty: "No organization records have been imported.",
  methodologySection: "Methods & coverage",
  methodologyTitle: "Reading the atlas",
  countingHeading: "What the register counts",
  countingDescription:
    "Networks are ordered by their anchor’s documented relationships or transfers within the selected scope. A shared donor or a common board member alone establishes neither control nor coordination.",
  periodFilterDescription:
    "A date filter includes records whose reported day, month, quarter or year overlaps the selected dates. Transfers count in full. Records with an unknown date appear only under all dates.",
  evidenceStandardsHeading: "Evidence and uncertainty",
  evidenceStandardsDescription:
    "Each relationship identifies its source, locator, attribution and methodology. Documented claims require a primary source. Reported claims, inferences, disputes and unknowns retain their labels. A source can be challenged.",
  accountingHeading: "Accounting boundaries",
  accountingDescription:
    "Gross transfers include each current transaction touching the stated boundary once. External funding enters from outside that boundary. Totals stay in original currencies. Undisclosed amounts are counted separately. A transfer through two members establishes no claim about the origin of particular funds.",
  coverageHeading: "Dataset coverage",
  syntheticCoverageDescription:
    "Synthetic records illustrate the research tools. No real-world findings appear in this mode.",
  separator: " · ",
  importedPrefix: " · Imported ",
  sampleSelectedFrom: " selected from ",
  sampleEligibleCoverage: " eligible organization-level records in ",
  noImportsDescription: "No source imports have been recorded.",
  registrationCoverageLimit:
    "Registration and filing-index records establish an organization’s presence in the source. Funding, outcomes and campaign participation require separate evidence.",
  projectMethodologyLink: "Project source and methodology",
  networkExplorerHeading: "Network explorer",
  networkExplorerDescription:
    "Explore incoming and outgoing connections. Line direction follows each recorded claim.",
  networkExplorerLimits:
    "The initial view follows up to 8 relationships per step. Expand up to four branches in pages of eight, up to three pages per branch and three degrees from the focus. The view shows up to 50 table rows and 16 graph edges. Solid lines indicate funding. Select a line to inspect its evidence.",
  officialEventTimelineHeading: "Official event timeline",
  eventTimingLimitation:
    "Dates show timing only. Financial activity alongside an event does not establish that a payment, activity or network caused the event.",
  beneficiaryStatementsHeading: "Source statements about beneficiaries",
  statedObjectivesHeading: "Stated objectives",
  objectiveNotCollected: "Not collected",
  objectiveNotDisclosed: "Not disclosed",
  sourceQuotation: (words: string) => "“" + words + "”",
  publisherCode: (code: string, label: string) => code + " · " + label,
  entityAttributeHeading: "Sourced attributes and name history",
  sourceAttributeHeading: "Entity attributes recorded here",
  attributeRevision: (
    attribute: string,
    series: string,
    revision: number,
    current: boolean,
  ) =>
    (attribute === "name" && !current ? "Historical name" : attribute) +
    (series ? " · " + series : "") +
    " · revision " +
    revision +
    (current ? " · current" : " · historical"),
  historicalNameMatch: "Historical name",
  campaignDeclarationHeading: "Source-declared effort",
  officialIdentifiersHeading: "Official identifiers",
  searchMatchedField: (field: string, value: string) => field + " · " + value,
  searchNextPageAction: "Next search results",
  searchFirstPageAction: "First search results",
  searchIndexSection: "Research index",
  searchPageTitle: "Search the atlas",
  noSearchResults: "No published records match this search and its filters.",
  networkDepthLabel: "Degrees of separation",
  degreeSingular: "degree",
  degreePlural: "degrees",
  graphAccessibleName: (visible: string, full: string) =>
    visible + " (" + full + ")",
  graphCounts: (entities: number, relationships: number) =>
    entities + " entities · " + relationships + " relationships",
  graphZoomGroup: "Network zoom",
  zoomOutLabel: "Zoom out",
  zoomOutSymbol: "−",
  zoomInLabel: "Zoom in",
  zoomInSymbol: "+",
  directedGraphLabel: "Directed relationships",
  graphViewportLabel: "Scrollable network graph",
  emptyRelationshipTable: "No published relationships match this view.",
  relationshipTableCaption: "Relationships and supporting evidence",
  relationshipFromColumn: "From",
  relationshipTypeColumn: "Relationship",
  relationshipToColumn: "To",
  relationshipEvidenceColumn: "Evidence",
  amountUndisclosed: "Undisclosed",
  relationshipChallengeSuffix: " · challenged",
  filterRelationshipLabel: "Relationship",
  filterGeographyLabel: "Geography",
  filterGeographicRoleLabel: "Geographic role",
  filterFromLabel: "From",
  filterThroughLabel: "Through",
  navigationSearchLabel: "Search the atlas",
  resultsSearchLabel: "Search records",
  submitSearchLabel: "Search",
  allFilterOption: "All",
  applyFiltersLabel: "Apply filters",
  skipToContent: "Skip to research",
  demonstrationBanner: "Demonstration mode · All records shown are synthetic.",
  mainNavigationLabel: "Main navigation",
  atlasNavigationLink: "Atlas",
  methodologyNavigationLink: "Methodology",
  footerAtlasDescription: "Public research atlas",
  footerMethodologyLink: "Evidence & methodology",
  profileSectionSuffix: " profile",
  entityTransfersHeading: "Transfers involving this organization",
  entityTransferScope:
    "These figures cover current, documented transfers in the atlas. Each group uses the original currency and counts a transaction once. The records may cover only part of the organization’s activity.",
  noEntityTransfers:
    "The atlas has no published transfer records for this organization.",
  entityTransferDirections: {
    incoming: "Received",
    outgoing: "Sent",
    self: "Self-transfers",
  },
  entityTransferMetricLabels: {
    entity_total: "Sum of known amounts",
    entity_count: "Transfer records",
    entity_unknown: "Records with undisclosed amounts",
  },
  transferRecordHeading: "Documented transfer",
  transferIdentifierLabel: "Ledger transaction key",
  filingTransactionIdentifierLabel: "Filing transaction identifier",
  transferRegisterLabel: "Transaction register",
  transferCategoryLabel: "Source category",
  transferBookingDateLabel: "Booking date",
  transferOriginalAmountLabel: "Original amount",
  financialFlowsHeading: "Documented financial flows",
  financialBoundaryDescription:
    "Current documented membership · all recorded dates · original currencies. Each subtotal includes known amounts only.",
  noCampaignTransfers:
    "No published transactions cross or fall within this boundary.",
  connectedRecordsHeading: "Connected records",
  exploreConnectionsAction: "Explore connections",
  profileSourcesHeading: "Source records",
  relationshipSourcesHint:
    "Individual relationship citations are available through the evidence links above.",
  statusSection: "Research atlas",
  databaseUnavailableHeading: "Research data unavailable",
  recordUnavailableHeading: "Record unavailable",
  databaseUnavailableDescription: "The database could not serve this request.",
  recordUnavailableDescription:
    "This record is outside the current published dataset.",
  retryLabel: "Retry",
  returnToAtlasLabel: "Return to the atlas",
  evidenceRevisionPrefix: "Relationship evidence · revision ",
  evidenceClassLabel: "Evidence class",
  evidenceChallengeLabel: "Challenge",
  publishedChallenge: "Published challenge",
  noPublishedChallenge: "No published challenge",
  attributedToLabel: "Attributed to",
  effectiveToLabel: "Effective through",
  reportingStartLabel: "Reporting period starts",
  reportingEndLabel: "Reporting period ends",
  fiscalYearLabel: "Reported fiscal year",
  calendarYearLabel: "Reported calendar year",
  recordSuppressionNotice: "This record has been withheld from display.",
  attributeSuppressionNotice: "A source field has been withheld from display.",
  claimReviewHeading: "Publication review",
  humanClaimReview: "A recorded human review accepted this revision.",
  automatedClaimReview: (rule: string, version: number) =>
    rule + " · version " + version,
  effectiveFromLabel: "Effective from",
  valueUnknown: "Unknown",
  methodologyVersionLabel: "Methodology version",
  limitationsLabel: "Limitations",
  relatedCitationsHeading: "Supporting and challenging records",
  sourceVersionSeparator: " · version ",
  sourceVersionPrefix: "Source record · version ",
  sourceTypeLabel: "Source type",
  locatorSeparator: "; ",
  retrievedLabel: "Retrieved",
  publicationDateLabel: "Publication date",
  extractionLabel: "Extraction",
  transformationLabel: "Transformation",
  reuseConditionsLabel: "Reuse conditions",
  checksumLabel: "Checksum (SHA-256)",
  unavailableChecksum: "Unavailable",
  originalFileAction: "Open original source file",
  availableVersionsHeading: "Available versions",
  versionLinkPrefix: "Version ",
  brandName: "Ends & Means",
  brandTagline: "See how influence works.",
  brandDescription: "Explore evidence-backed public records.",
  sourceMarkerLabel: "Source",
  calculationRecordsLabel: "Underlying records",
  calculationPartial: " · Partial coverage",
  calculationComplete: " · Complete for this view",
  valueUnverified: "Unverified",
  noKnownAmount: "No known amount",
  sourceLocatorLabel: "Page, section or record locator",
  filingDateLabel: "Filing date",
  noCalculationRecords: "No contributing records in this view.",
  nextCalculationRecords: "Next contributing records",
  financialMetricLabels: {
    gross_known: "Gross transfers",
    external_known: "Incoming external funding",
    internal_known: "Internal transfers",
    outgoing_known: "Leaving the campaign",
    unknown_amounts: "Records with unknown amounts",
  },
  coverageMetricLabels: {
    entities: "entities",
    records: "records",
    claims: "claims",
  },
  calculationMethodVersion: (version: string) => "Method v" + version,
  searchResultsCount: (n: number) =>
    n + (n === 1 ? " result on this page" : " results on this page"),
  calculationAmount: (amount: string | null, currency: string) =>
    (amount ?? "Amount undisclosed") + " " + currency,
  displayedCountsMethod:
    "Method v1. Search counts the displayed matching records, up to 60 per page. The graph counts the distinct endpoints and relationship records drawn in this view.",
  calculationBasisLabels: {
    source: "Source record",
    relationship: "Relationship",
    transfer: "Transfer",
    membership: "Membership",
    entity: "Entity",
  },
  calculationUnavailable: "Calculation unavailable",
  calculationDescriptions: {
    entity_total:
      "Method v1. Sum the known signed amounts for this organization, direction and currency. The ledger also lists any contributing records with an undisclosed amount.",
    entity_count:
      "Method v1. Count each current, documented transfer once within the organization, direction and currency shown on the profile. Self-transfers have their own group.",
    entity_unknown:
      "Method v1. Count current transactions with an undisclosed amount in the selected organization, direction and currency. An undisclosed amount has no numeric value.",
    import:
      "Method v1. The import manifest records the eligible rows in the original archive and its selection rule. These are the selected source records from the same archive checksum.",
    entities: "Count of published entity IDs visible to this reader.",
    records: "Count of source versions permitted for display to this reader.",
    claims:
      "Count of current published relationship IDs visible to this reader.",
    documented_links:
      "Method v1. Count distinct documented, unchallenged relationships incident to the anchor within the selected period, geography and category. A self-link counts once. Ties use the stable anchor identifier.",
    documented_transfers:
      "Method v1. Count distinct eligible transfer records incident to the anchor within the selected period, geography and category. Each transaction counts once. Ties use the stable anchor identifier.",
    rank: "Count distinct matching relationships touching at least one documented, unchallenged campaign member.",
    gross_known:
      "Sum known amounts for current transactions touching the stated boundary, once per identity and currency.",
    external_known:
      "Sum known amounts entering from a non-member to a member, in the reported currency.",
    internal_known:
      "Sum known amounts for transfers between two members, in the reported currency.",
    outgoing_known:
      "Sum known amounts leaving a member for a non-member, in the reported currency.",
    unknown_amounts:
      "Count transactions with undisclosed amounts touching the stated boundary, by currency.",
  },
} as const;
