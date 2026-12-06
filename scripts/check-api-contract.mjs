// Database grants form the runtime boundary. Check authored SQL references before build.
import ts from "typescript";
import { readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { governance } from "../ui-governance.config.mjs";

function sqlStrings(source) {
  const strings = [];
  const ast = ts.createSourceFile("query.ts", source, ts.ScriptTarget.Latest, true);
  function visit(node) {
    if (ts.isStringLiteralLike(node)) strings.push(node.text);
    if (ts.isTemplateExpression(node))
      strings.push([node.head.text, ...node.templateSpans.map(s => s.literal.text)].join("$EXPR"));
    ts.forEachChild(node, visit);
  }
  visit(ast);
  return strings;
}

export function references(source, contract) {
  const views = new Set(Object.keys(contract.views));
  const functions = new Set(Object.keys(contract.functions).map(s => s.split("(")[0]));
  const errors = new Set();
  for (const literal of sqlStrings(source)) {
    const sql = literal.replace(/\/\*[\s\S]*?\*\/|--[^\n]*|'(?:''|[^'])*'/g, " ");
    if (!/\b(?:select|from|join|api\.)/i.test(sql)) continue;
    const ctes = new Set(Array.from(sql.matchAll(/\b(\w+)\s*(?:\([\w,\s]+\))?\s+AS\s+(?:(?:NOT\s+)?MATERIALIZED\s+)?\(/gi), m => m[1]));
    for (const ref of sql.matchAll(/\b(\w+)\s*\.\s*(\w+)\s*\(/g)) {
      if (ref[1] !== contract.schema || !functions.has(ref[2])) errors.add(ref[0]);
    }
    for (const ref of sql.matchAll(/\b(?:FROM|JOIN)\s+(?:LATERAL\s+)?(?!LATERAL\b)(["$\w.]+)/gi)) {
      const name = ref[1];
      if (ctes.has(name) || ["unnest","pg_snapshot_xip"].includes(name)) continue;
      const [schema, object, extra] = name.split(".");
      if (schema !== contract.schema || extra || (!views.has(object) && !functions.has(object)))
        errors.add(name);
    }
  }
  return [...errors];
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const contract = JSON.parse(readFileSync("governance/api-v1.json", "utf8"));
  const directory = join(governance.root, governance.queryDirectory);
  const errors = readdirSync(directory).filter(name => name.endsWith(".ts")).flatMap(name =>
    references(readFileSync(join(directory, name), "utf8"), contract).map(ref => name + ": " + ref)
  );
  if (errors.length) {
    console.error("Reader SQL references outside the v1 contract", errors);
    process.exitCode = 1;
  } else console.log("Web reader SQL uses the registered v1 surface");
}
