// Graphviz lengths use inches. Equal-sized nodes encode no ranking.
export const graphLayout = {
  engine: "circo",
  nodeWidth: 2.4,
  nodeHeight: 0.5,
  labelCharacters: 24,
  nodeFontSize: 12,
  circularSpacing: 0.65,
} as const;
export const graphZoom = { minimum: 1, maximum: 3, step: 0.5 } as const;
