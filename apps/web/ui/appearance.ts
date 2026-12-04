// Semantic presentation slots. Values come from Bootstrap or the graph theme.
export const appearance = {
  citationMarker: "citation-marker",
  currentNavigationLink: "fw-bold text-decoration-underline",
  skipLink: "visually-hidden-focusable",
  demonstrationBanner:
    "text-center text-warning-emphasis bg-warning-subtle py-1 small",
  masthead: "border-bottom",
  mastheadNavigation:
    "d-flex flex-wrap gap-3 align-items-center justify-content-between py-3",
  brandLink: "navbar-brand fs-3 fw-bold",
  mainNavigationLinks: "d-flex gap-3",
  mainContent: "py-4",
  footer: "border-top",
  footerContents: "d-flex flex-wrap justify-content-between gap-3 py-3",
  pageHeader:
    "d-flex flex-wrap align-items-end justify-content-between gap-3 mb-4",
  sectionLabel: "small text-body-secondary fw-semibold text-uppercase mb-1",
  pageTitle: "display-5 fw-semibold",
  networkDepthChoices: "d-flex gap-3 mb-3",
  searchForm: "d-flex gap-2",
  filterForm: "g-2 align-items-end border-top border-bottom py-3 mb-4",
  filterFieldColumn: "",
  filterSubmitColumn: "",
  accessibleTableCaption: "visually-hidden",
  relationshipAmount: "d-block",
  networkCard: "mb-2",
  networkToolbar: "d-flex gap-2 align-items-center justify-content-between",
  networkZoomControls: "",
  graphZoomFrame: "graph-zoom-frame",
  graphZoomContent: "graph-zoom-content",
  graphDrawing: "graph-drawing",
  researchSection: "mb-4",
  sectionHeader:
    "d-flex flex-wrap align-items-baseline justify-content-between gap-2",
  sectionHeading: "h3",
  supportingText: "small text-body-secondary",
  emptyState: "border",
  fieldsList: "border-top",
  fieldRow: "g-2 py-2 border-bottom",
  fieldName: "",
  fieldValue: "mb-0 text-break",
  metricHeading: "h5",
  metricList: "d-flex flex-wrap gap-4",
  metricEntry: "d-flex flex-column-reverse",
  metricLabel: "small text-body-secondary text-capitalize",
  metricValue: "h4 mb-0",
  recordRow: "",
  recordLabel: "d-block text-body-secondary",
  recordDescription: "small text-body-secondary",
  discoveryColumns: "g-4",
  featuredNetworkColumn: "",
  rankedCampaignsColumn: "",
  directoryList: "g-3 list-unstyled",
  directoryEntry: "",
  readingColumn: "",
  recordList: "mb-3",
  rankedRecordList: "mb-3",
} as const;

export type AppearanceSlot = keyof typeof appearance;
export function slot(name: AppearanceSlot) {
  return { "data-slot": name, className: appearance[name] };
}

export const componentOptions = {
  readingColumn: { lg: 9, xl: 8 },
  filterFieldColumn: { xs: 6, md: true },
  filterSubmitColumn: { xs: "auto" as const },
  featuredNetworkColumn: { lg: 8 },
  rankedCampaignsColumn: { lg: 4 },
  fieldName: { sm: 4 },
  fieldValue: { sm: 8 },
  directoryGrid: { xs: 1, sm: 2, lg: 3 },
  recordList: { variant: "flush" as const },
  emptyState: { variant: "light" as const },
  graphZoomButton: { size: "sm" as const },
  relationshipTable: { responsive: true, hover: true },
};
