// Equal-size labels keep node geometry independent of rank or financial value.
export const graphLayout = {
  nodeWidth: 184,
  nodeHeight: 70,
  mechanismLineHeight: 14,
  labelCharacters: 24,
  // Two label lines: the recorded amount for transfers, then evidence class and age.
  evidenceLabel: { width: 265, height: 40, labelpos: "l" },
  labelLineOffset: 9,
  labelCharacterWidth: 7.5,
  amountCharacterWidth: 11,
  labelPadding: 20,
  nonfinancialDashes: "5 3",
  // Right-angle routing: minimum horizontal run leaving a node, and port distance from its corners.
  stub: 16,
  portInset: 6,
  spacing: { rankdir: "LR", nodesep: 30, edgesep: 20, ranksep: 72, marginx: 10, marginy: 10 },
} as const;
export const graphZoom = { minimum: 1, maximum: 3, step: 0.5 } as const;

// Keep the two-line excerpt identical in server rendering, print and hydration.
export function objectiveLines(statement: string) {
  const lines: string[] = [];
  let rest = statement.trim().replace(/\s+/g, " ");
  const width = graphLayout.labelCharacters;
  while (rest && lines.length < 2) {
    if (rest.length <= width) { lines.push(rest); break; }
    const space = rest.lastIndexOf(" ", width - 1);
    const end = space > 0 ? space : width - 1;
    const line = rest.slice(0, end);
    lines.push(lines.length === 1 ? line + "…" : line);
    rest = rest.slice(end).trimStart();
  }
  return lines;
}
