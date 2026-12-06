import ts from "typescript";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { root, owners, slots, options, copyKeys } from "./ui-owners.mjs";
import { governance as g } from "../ui-governance.config.mjs";
const requested = process.argv[2];
const entries = [];
const files = new Map();
function locations(file) {
  if (files.has(file)) return files.get(file);
  const source = ts.createSourceFile(file, readFileSync(join(root, file), "utf8"), ts.ScriptTarget.Latest, true);
  const functions = new Map(), strings = new Map();
  let route = 0;
  function visit(node) {
    const line = () => source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1;
    if (ts.isFunctionDeclaration(node) && node.name) {
      functions.set(node.name.text, line());
      if (node.modifiers?.some(m => m.kind === ts.SyntaxKind.DefaultKeyword) ||
          (node.modifiers?.some(m => m.kind === ts.SyntaxKind.ExportKeyword) &&
           /^(GET|POST|PUT|PATCH|DELETE)$/.test(node.name.text))) route = line();
    }
    if (ts.isExportAssignment(node)) route = line();
    if (ts.isStringLiteralLike(node) && !ts.isLiteralTypeNode(node.parent) && !strings.has(node.text)) {
      strings.set(node.text, line());
    }
    ts.forEachChild(node, visit);
  }
  visit(source);
  const result = { functions, strings, route };
  files.set(file, result);
  return result;
}
for (const [kind, map] of Object.entries(owners)) {
  for (const [name, file] of Object.entries(map)) {
    const source = locations(file);
    const line = kind === "route" ? source.route :
      kind === "control" ? source.strings.get(name) : source.functions.get(name) ?? source.strings.get(name);
    if (!line) throw new Error("Missing source location for " + kind + "." + name + " in " + file);
    entries.push({ kind, name, file, line });
  }
}
for (const [kind, map, file] of [
  ["slot", slots, g.slots],
  ["option", options, g.slots],
  ["copy", copyKeys, g.copy],
])
  for (const [name, line] of map) entries.push({ kind, name, file, line });
const settings = ts.createSourceFile(g.graphSettings, readFileSync(join(root, g.graphSettings), "utf8"), ts.ScriptTarget.Latest, true);
function recordFields(kind, source, prefix, object) {
  if (ts.isAsExpression(object)) return recordFields(kind, source, prefix, object.expression);
  if (!ts.isObjectLiteralExpression(object)) return;
  for (const field of object.properties) {
    if (!ts.isPropertyAssignment(field)) continue;
    const name = prefix + "." + field.name.text;
    const line = source.getLineAndCharacterOfPosition(field.name.getStart(source)).line + 1;
    entries.push({kind, name, file: source.fileName, line});
    recordFields(kind, source, name, field.initializer);
  }
}
for (const statement of settings.statements) {
  if (!ts.isVariableStatement(statement)) continue;
  for (const item of statement.declarationList.declarations)
    if (item.initializer) recordFields("setting", settings, item.name.getText(settings), item.initializer);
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
const explainers = ts.parseJsonText(g.mechanismExplainers, readFileSync(join(root,g.mechanismExplainers),"utf8"));
for (const group of explainers.statements[0].expression.properties)
  recordFields("explainer", explainers, group.name.text, group.initializer);
const metrics = ts.parseJsonText(g.metricRegistry, readFileSync(join(root,g.metricRegistry),"utf8"));
for (const item of metrics.statements[0].expression.properties) {
  entries.push({kind:"metric",name:item.name.text,file:g.metricRegistry,
    line:metrics.getLineAndCharacterOfPosition(item.name.getStart(metrics)).line+1});
  const versions = item.initializer.properties;
  const active = versions.reduce((latest, next) => Number(next.name.text) > Number(latest.name.text) ? next : latest);
  recordFields("metric", metrics, item.name.text, active.initializer);
}
let target = requested;
for (const [group, {field, ids}] of Object.entries(g.migratedMetricCopy)) {
  for (const id of ids) {
    const former = group + "." + id;
    if (requested === former || requested === "copy." + former) target = "metric." + id + "." + field;
  }
}
const matches = entries.filter(
  (e) =>
    !target || target === e.name || target === e.kind + "." + e.name,
);
for (const { kind, name, file, line } of matches)
  console.log(
    kind + "  " + name + "  " + join(g.root, file) + (line ? ":" + line : ""),
  );
if (!matches.length) {
  console.error("Unknown UI pointer: " + requested);
  process.exitCode = 1;
}
