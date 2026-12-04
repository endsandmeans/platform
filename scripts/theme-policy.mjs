// Palette declarations are the only source of literal colors. Preserve URLs in quoted strings.
export function themeIssues(source) {
  const rules = source.replace(/\/\*[\s\S]*?\*\/|^\s*\/\/[^\n]*/gm, "")
    .replace(/^\$em-(?:light|dark)\s*:\s*\([^;]*?\);/gm, "");
  const issues = [];
  if (/(?:#|%23)[\da-f]{3,8}\b|\brgba\s*\(/i.test(rules))
    issues.push("Define literal colors in the theme palette maps");
  for (const match of rules.matchAll(/(?:^|[;{\s])(?:border-(?:[\w-]+-)?radius|rx|ry)\s*:\s*([^;}]+)/g)) {
    const value = match[1].replace(/!important/g, "").trim();
    if (!value.split(/\s+/).every(t => ["0", "inherit", "var(--em-radius)", "var(--em-radius-sm)"].includes(t)))
      issues.push("Use the registered panel or control radius: " + value);
  }
  return issues;
}
