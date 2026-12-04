// Equal-size labels keep node geometry independent of rank or financial value.
export const graphLayout = {
  nodeWidth: 184,
  nodeHeight: 36,
  labelCharacters: 24,
  evidenceLabel: { width: 265, height: 24, labelpos: "l" },
  nonfinancialDashes: "5 3",
  spacing: { rankdir: "LR", nodesep: 30, edgesep: 20, ranksep: 72, marginx: 10, marginy: 10 },
} as const;
export const graphZoom = { minimum: 1, maximum: 3, step: 0.5 } as const;
