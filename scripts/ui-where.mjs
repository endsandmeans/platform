import ts from "typescript";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { root, owners, slots, options, copyKeys } from "./ui-owners.mjs";
import { governance as g } from "../ui-governance.config.mjs";
const requested = process.argv[2];
const entries = [];
for (const [kind, map] of Object.entries(owners)) {
  for (const [name, file] of Object.entries(map)) {
    const lines = readFileSync(join(root, file), "utf8").split("\n");
    const line = lines.findIndex(
      (s) =>
        s.includes("function " + name + "(") ||
        s.includes('"' + name + '"') ||
        (kind === "route" &&
          /export (?:default|(?:async )?function (?:GET|POST|PUT|PATCH|DELETE)\b)/.test(
            s,
          )),
    );
    entries.push({ kind, name, file, line: line + 1 });
  }
}
for (const [kind, map, file] of [
  ["slot", slots, g.slots],
  ["option", options, g.slots],
  ["copy", copyKeys, g.copy],
])
  for (const [name, line] of map) entries.push({ kind, name, file, line });
const settings = ts.createSourceFile(g.graphSettings, readFileSync(join(root, g.graphSettings), "utf8"), ts.ScriptTarget.Latest, true);
function recordSettings(prefix, object) {
  if (ts.isAsExpression(object)) return recordSettings(prefix, object.expression);
  if (!ts.isObjectLiteralExpression(object)) return;
  for (const field of object.properties) {
    if (!ts.isPropertyAssignment(field)) continue;
    const name = prefix + "." + field.name.getText(settings);
    entries.push({kind: "setting", name, file: g.graphSettings,
      line: settings.getLineAndCharacterOfPosition(field.name.getStart(settings)).line + 1});
    recordSettings(name, field.initializer);
  }
}
for (const statement of settings.statements) {
  if (!ts.isVariableStatement(statement)) continue;
  for (const item of statement.declarationList.declarations)
    if (item.initializer) recordSettings(item.name.getText(settings), item.initializer);
}
const formatter = ts.createSourceFile(g.displayFormat, readFileSync(join(root, g.displayFormat), "utf8"), ts.ScriptTarget.Latest, true);
function formatEntries(node) {
  if (ts.isReturnStatement(node) && node.expression && ts.isObjectLiteralExpression(node.expression)) {
    for (const property of node.expression.properties) {
      if (property.name)
        entries.push({kind: "format", name: property.name.getText(formatter), file: g.displayFormat,
          line: formatter.getLineAndCharacterOfPosition(property.name.getStart(formatter)).line + 1});
    }
  }
  ts.forEachChild(node, formatEntries);
}
formatEntries(formatter);
const templates = ts.parseJsonText(
  g.claimTemplates,
  readFileSync(join(root, g.claimTemplates), "utf8"),
);
for (const group of templates.statements[0].expression.properties) {
  if (!ts.isObjectLiteralExpression(group.initializer)) continue;
  for (const item of group.initializer.properties) {
    entries.push({
      kind: "claim-template",
      name: group.name.text + "." + item.name.text,
      file: g.claimTemplates,
      line:
        templates.getLineAndCharacterOfPosition(item.name.getStart(templates))
          .line + 1,
    });
  }
}
const metrics = ts.parseJsonText(g.metricRegistry, readFileSync(join(root,g.metricRegistry),"utf8"));
for (const item of metrics.statements[0].expression.properties) {
  entries.push({kind:"metric",name:item.name.text,file:g.metricRegistry,
    line:metrics.getLineAndCharacterOfPosition(item.name.getStart(metrics)).line+1});
}
const matches = entries.filter(
  (e) =>
    !requested || requested === e.name || requested === e.kind + "." + e.name,
);
for (const { kind, name, file, line } of matches)
  console.log(
    kind + "  " + name + "  " + join(g.root, file) + (line ? ":" + line : ""),
  );
if (!matches.length) {
  console.error("Unknown UI pointer: " + requested);
  process.exitCode = 1;
}
