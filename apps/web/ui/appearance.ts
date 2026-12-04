// Semantic presentation slots. Values come from Bootstrap or the graph theme.
export const appearance = {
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
  filterForm: "row g-2 align-items-end border-top border-bottom py-3 mb-4",
  filterFieldColumn: "col-6 col-md",
  filterSubmitColumn: "col-auto",
  accessibleTableCaption: "visually-hidden",
  relationshipAmount: "d-block",
  networkCard: "card mb-2",
  networkToolbar:
    "card-header d-flex gap-2 align-items-center justify-content-between",
  networkZoomControls: "btn-group",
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
  fieldRow: "row g-2 py-2 border-bottom",
  fieldName: "col-sm-4",
  fieldValue: "col-sm-8 mb-0 text-break",
  metricHeading: "h5",
  metricList: "d-flex flex-wrap gap-4",
  metricEntry: "d-flex flex-column-reverse",
  metricLabel: "small text-body-secondary text-capitalize",
  metricValue: "h4 mb-0",
  recordRow: "list-group-item",
  recordLabel: "d-block text-body-secondary",
  recordDescription: "small text-body-secondary",
  discoveryColumns: "row g-4",
  featuredNetworkColumn: "col-lg-8",
  rankedCampaignsColumn: "col-lg-4",
  directoryList: "row row-cols-1 row-cols-sm-2 row-cols-lg-3 g-3 list-unstyled",
  directoryEntry: "col",
  readingColumn: "col-lg-9 col-xl-8",
  recordList: "list-group list-group-flush mb-3",
  rankedRecordList: "list-group list-group-flush mb-3 list-group-numbered",
} as const;

export type AppearanceSlot = keyof typeof appearance;
export function slot(name: AppearanceSlot) {
  return { "data-slot": name, className: appearance[name] };
}

export const componentOptions = {
  emptyState: { variant: "light" as const },
  graphZoomButton: { size: "sm" as const },
  relationshipTable: { responsive: true, hover: true },
};
