import explorerWording from "../../../governance/explorer-wording.json";
import type { Documentation } from "../lib/queries/types";
import { display } from "./format";
// Interface copy. Original record text stays attributed to its publisher.
export const copy = {
  publicDiscovery: explorerWording.publicDiscovery["1"],
  racePage: explorerWording.racePage,
  fundingTree: explorerWording.fundingTree["1"],
  focusComparison: explorerWording.focusComparison,
  watch: explorerWording.watch,
  factReleaseClocks: explorerWording.factReleaseClocks,
  filingLocator: explorerWording.filingLocator,
  disclosureHistory: explorerWording.disclosureHistory,
  disclosureComparisonDay: explorerWording.disclosureComparisonDay,
  disclosureCompare: explorerWording.disclosureCompare,
  disclosureChosen: explorerWording.disclosureChosen,
  disclosureCurrent: explorerWording.disclosureCurrent,
  disclosureLimit: explorerWording.disclosureLimit,
  noTimedFact: explorerWording.noTimedFact,
  publisherFilingClock: explorerWording.publisherFilingClock,
  siteReleaseClock: explorerWording.siteReleaseClock,
  laterDisclosure: explorerWording.laterDisclosure,
  earlierDisclosedSpending: explorerWording.earlierDisclosedSpending,
  laterDisclosedFunding: explorerWording.laterDisclosedFunding,
  filingCoverage: explorerWording.filingCoverage,
  coverageScope: explorerWording.coverageScope,
  mechanismHeading: explorerWording.mechanismHeading,
  noDocumentedMechanism: explorerWording.noDocumentedMechanism,
  qualifyingOrganizations:(count:string)=>count+explorerWording.organizationsInScope,
  documentedSteps:(count:string)=>count+explorerWording.stepUnit,
  shortMechanism:explorerWording.shortMechanism,
  participantHeading: explorerWording.participantHeading,
  infrastructureScope: explorerWording.infrastructureScope,
  participantRoles: explorerWording.participantRoles,
  contributorHeading: explorerWording.contributorHeading,
  contributorRule: explorerWording.contributorRule,
  sortedContributions: explorerWording.sortedContributions,
  creditedCommittee: explorerWording.creditedCommittee,
  contributorAmount: explorerWording.contributorAmount,
  contributorShare: explorerWording.contributorShare,
  participantFilingLines: explorerWording.participantFilingLines,
  pairConjunction: explorerWording.pairConjunction,
  unnamedContributor:(n:string)=>explorerWording.unnamedContributorText+n,
  participantLine:(n:string)=>explorerWording.participantLineText+n,
  participantShared:(n:string,all:string)=>explorerWording.sharedWithText+n+(n==="1" ? explorerWording.servedSingularText : explorerWording.servedText)+all,
  contributorCount:(n:string,names:string)=>n+explorerWording.gaveToText+names,
  receiptCurrency: (currency:string) => currency + explorerWording.receiptUnit,
  organizationAttributeLabels: explorerWording.organizationAttributeLabels,
  organizationAttributeHeading: explorerWording.organizationAttributeHeading,
  attributeColumn: explorerWording.attributeColumn,
  notApplicableAttribute: explorerWording.notApplicableAttribute,
  notCollectedAttribute: explorerWording.notCollectedAttribute,
  peerPosition: explorerWording.peerPosition,
  peerQuartiles: explorerWording.peerQuartiles,
  committeeTimeline: explorerWording.committeeTimeline,
  receiptTraceHeading: explorerWording.receiptTraceHeading,
  undisclosedSourceName: explorerWording.undisclosedSourceName,
  receiptCycle: explorerWording.receiptCycle,
  receiptTraceBoundary: explorerWording.receiptTraceBoundary,
  orderAttribute: explorerWording.orderAttribute,
  ascendingAttributeOrder: explorerWording.ascendingAttributeOrder,
  receiptLimit: explorerWording.receiptLimit,
  ageDays: (days:string) => days + explorerWording.ageUnit,
  tooFewPeers: (n:string) => explorerWording.fewPeers + " · " + n + explorerWording.peerOrganizations,
  populationPosition: (n:string,p:string,jurisdiction:string,kind:string) => n + explorerWording.peerOrganizations + " · " + kind + explorerWording.sameJurisdiction + jurisdiction + " · " + explorerWording.positionText + " " + p + "%",
  receiptStep: (recipient:string,share:string | null,currency:string,payer:string) =>
    recipient + explorerWording.receivedText + (share === null ? "" : share + explorerWording.ofIts) +
      currency + explorerWording.receiptFrom + payer + (share === null ? explorerWording.unknownReceiptFraction : ""),

  undisclosedPayerNode: explorerWording.undisclosedPayerNode,
  smallerTransferCount: (n: number) => display.number(n) + (n === 1 ? explorerWording.smallerSingular : explorerWording.smallerPlural),
  collapseSmallerLines: explorerWording.collapseSmallerLines,
  drawSmallerLines: explorerWording.drawSmallerLines,
  filedPurpose: explorerWording.filedPurpose,
  filedIndicator: explorerWording.filedIndicator,

  explorerTrail: explorerWording.explorerTrail,
  explorerJump: explorerWording.explorerJump,
  explorerQuestionHeading: explorerWording.explorerQuestionHeading,
  explorerSentQuestion: explorerWording.explorerSentQuestion,
  explorerReceivedQuestion: explorerWording.explorerReceivedQuestion,
  explorerDiagramToggle: explorerWording.explorerDiagramToggle,
  explorerGuide: explorerWording.explorerGuide,
  explorerDetailHeading: explorerWording.explorerDetailHeading,
  explorerTotalsHeading: explorerWording.explorerTotalsHeading,
  explorerUnknownAmounts: explorerWording.explorerUnknownAmounts,
  explorerOrientationV1: (name: string, mode: string, depth: number, period: string) =>
    (mode === "outgoing-transfers" ? explorerWording.orientationV1.outgoing : mode === "incoming-transfers" ? explorerWording.orientationV1.incoming : explorerWording.orientationV1.all) +
    name + " · " + display.number(depth) + (depth === 1 ? explorerWording.orientationV1.step : explorerWording.orientationV1.steps) + " · " + period,
  invalidComparisonDay: "Choose a valid comparison day through today.",
  shareResearchView: "Share this view",
  openAvailableEdition: "Open this view in the available data edition",
  editionUnavailableHeading: "This data edition is unavailable",
  editionUnavailableDescription: "The requested data edition or comparison day is unavailable. Opening the available view may change or remove records.",
  graphEvidenceLegend: explorerWording.graphEvidenceLegendV2,
  connectionLimitation: "Connections do not establish coordination, control or intent.",
  previewEvidence: "Evidence classifications include documented, reported, inferred, disputed and unknown.",
  graphAnchor: (name: string) => "Connections around " + name,
  graphScopeLabel: "Displayed connections",
  graphAllRelationshipTypes: "All relationship types",
  graphAllEvidenceClasses: "All evidence classifications",
  graphRankedEvidenceScope: (metric: string) =>
    "Documented, unchallenged evidence. Anchor ranking by " + metric + ".",
  graphExpandedScope: (branches: string[], limit: number) =>
    "The selected depth applies to the initial network. Expanded at " +
    branches.join(", ") + ". Branches can reach up to " +
    display.number(limit) + " degrees from the anchor.",

  publishedDataVersion: (version: string) => "Data version " + version,
  documentationLabel: (date?: Documentation | null, short = false): string => {
    if (!date?.sources.length) return copy.lastDocumented + copy.separator + copy.dateUnknown;
    const periods = [...new Set(date.sources.map(source => display.period(source.period)))];
    const pieces = [copy.lastDocumented + " " + periods.join(copy.documentationPeriodSeparator)];
    if (periods.length > 1) pieces.push(copy.overlappingDocumentation);
    if (!short && date.age_min_days !== null && date.age_max_days !== null)
      pieces.push(copy.daysOld(date.age_min_days, date.age_max_days));
    if (date.status === "older") pieces.push(copy.olderRecord);
    if (date.status === "uncertain") pieces.push(copy.uncertainRecordAge);
    if (date.status === "future") pieces.push(copy.futureDatedRecord);
    return pieces.join(copy.separator);
  },
  lastDocumented: "Last documented",
  dateUnknown: "Date unknown",
  overlappingDocumentation: "Overlapping source dates",
  olderRecord: "Older record",
  uncertainRecordAge: "Age may exceed the threshold",
  futureDatedRecord: "Future-dated source",
  documentationPeriodSeparator: " / ",
  daysOld: (minimum: number, maximum: number) => minimum === maximum
    ? display.number(minimum) + (minimum === 1 ? " day old" : " days old")
    : display.number(minimum) + "–" + display.number(maximum) + " days old",
  documentationReference: (day: string, days: number) =>
    "Age on " + display.period(day) + ". Older records exceed " + display.number(days) + " days.",
  relationshipFilterPeriod: (range: string) => "Relationship period · " + range,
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
  exportFilterUnavailable: "Choose a listed category, geography or role and valid calendar dates for the download.",
  personExportLimit: "Downloads omit people, their relationships and branches reachable only through them.",
  downloadNetworkRecords: "Download eligible network records and citations (JSON)",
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
    "Method v1. Find one shortest path of up to three steps in the filtered table. Assertion ID breaks ties. Transfer paths use the latest accepted, documented and unchallenged transaction revisions in their original currencies. A path cannot establish the origin of particular funds.",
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
    display.number(depth) +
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
  networkRankScore: (score: number, metric: string) => metric + " · " + display.number(score),
  networkFinancialFlowsHeading:
    "Transfers across the displayed network boundary",
  networkFinancialBoundaryDescription:
    "The boundary contains the anchor and every endpoint in this filtered network table. Each eligible transfer touching that boundary counts once in its original currency. Incoming and outgoing include transfers that cross its edge.",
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
    "Gross transfers include the latest accepted revision of each transaction touching the stated boundary once. External funding enters from outside that boundary. Totals stay in original currencies. Undisclosed amounts are counted separately. A transfer through two members establishes no claim about the origin of particular funds.",
  coverageHeading: "Dataset coverage",
  syntheticCoverageDescription:
    "Synthetic records illustrate the research tools. No real-world findings appear in this mode.",
  separator: " · ",
  importedPrefix: " · Imported ",
  sampleSelectedFrom: " selected from ",
  sampleEligibleCoverage: " eligible organization-level records in ",
  noImportsDescription: "No source imports have been recorded.",
  reconciliationHeading: "Publisher checks",
  importResultLabels: { unreconciled: "Unreconciled import", unchecked: "Import checks unavailable",
    partial: "Partial reconciliation", matched: "Matched controls" },
  importCheckLabels: { archive_rows: "Publisher file rows", sample_records: "Selected records",
    itemized_amount: "Selected itemized amounts", filing_disbursements: "Whole-filing disbursements" },
  importCheckStatuses: { matched: "matched", mismatch: "unreconciled", unavailable: "unavailable",
    not_comparable: "not comparable to this sample" },
  reconciliationLimit: "Checks compare the same population, currency and reporting scope. Record counts and itemized amounts must match exactly. A bounded sample cannot be compared with a whole filing.",
  unreconciledTotals: "Unreconciled totals",
  unreconciledReaderNotice: "A publisher check failed. Counts and totals that use this import are unreconciled.",
  reviewImportChecks: "Review publisher checks",
  markUnreconciled: (value: string, failed: boolean) => failed ? value + " · Unreconciled" : value,
  sourceSelectionHeading: "How sources are chosen",
  provisionalSourceSelection:
    "The provisional criteria favor official, traceable records with machine-readable fields, terms that allow the intended use, and coverage that fills a gap across sectors or jurisdictions. A subject’s name, cause or viewpoint plays no part in selection.",
  officialSourceScope:
    "The bounded local collection covers federal committee registrations, one class of outgoing committee transfers, and nonprofit filing-index entries. The import receipts identify the periods and sample sizes available here.",
  missingSourceCoverage:
    "State and local election filings, individual contributions, nonprofit grants and complete tax-return schedules are outside these samples.",
  unevenDisclosure:
    "Disclosure differs across record types. Small organizations eligible for Form 990-N provide fewer details. Many nonprofit annual returns omit contributors’ identities from public inspection, with exceptions for private foundations and certain political organizations. An absent connection does not establish inactivity.",
  disclosureGuidanceLink: "IRS guidance on public contributor information",
  registrationCoverageLimit:
    "Registration and filing-index records establish an organization’s presence in the source. Funding, outcomes and campaign participation require separate evidence.",
  projectMethodologyLink: "Project source and methodology",
  networkExplorerHeading: "Network explorer",
  networkExplorerDescription:
    "Explore incoming and outgoing connections. Line direction follows each recorded claim.",
  networkExplorerLimits:
    "The initial view follows up to 8 relationships per step. Expand up to four branches in pages of eight, up to three pages per branch and two degrees from the focus. The view shows up to 50 table rows and 16 graph edges. Select a line to inspect its evidence.",
  officialEventTimelineHeading: "Official event timeline",
  eventTimingLimitation:
    "Dates show timing only. Financial activity alongside an event does not establish that a payment, activity or network caused the event.",
  beneficiaryStatementsHeading: "Source statements about beneficiaries",
  statedObjectivesHeading: "Stated objectives",
  objectiveNotCollected: "Not collected",
  statedObjectiveLabel: "Stated objective",
  moreStatedObjectives: (count: number) => "+" + display.number(count) + " more",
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
    display.number(revision) +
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
    display.number(entities) + " entities · " + display.number(relationships) + " relationships",
  graphZoomGroup: "Network zoom",
  graphLegendFunding: "Funding",
  graphLegendOther: "Other relationship",
  graphLegendPath: "Traced path",
  graphLegendFocus: "Focus entity",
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
    "These figures use the latest accepted revision of each documented transfer in the atlas. Each group uses the original currency and counts a transaction once. The records may cover only part of the organization’s activity.",
  noEntityTransfers:
    "The atlas has no published transfer records for this organization.",
  entityTransferDirections: {
    incoming: "Received",
    outgoing: "Sent",
    self: "Self-transfers",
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
    rule + " · version " + display.number(version),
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
  namedMetricVersion: (name: string, version: string) => name + " · Method v" + display.number(version),
  metricFormula: (value: string) => "Formula · " + value,
  metricInclusion: (value: string) => "Included records · " + value,
  metricLimitations: (value: string) => "Limitations · " + value,
  metricMethodologyVersion: (value: string) => "Methodology v" + value,
  searchResultsCount: (n: number) =>
    display.number(n) + (n === 1 ? " result on this page" : " results on this page"),
  calculationAmount: (amount: string | null, currency: string) =>
    display.currency(amount, currency, "Amount undisclosed"),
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
} as const;
