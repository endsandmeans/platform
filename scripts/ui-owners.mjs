// Source locations are shared by lookup and CI so pointers cannot drift independently.
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import ts from "typescript";
import { governance as g } from "../ui-governance.config.mjs";

export const root = resolve(g.root);
export const owners = Object.fromEntries(
  Object.entries(g.registries).map(([kind, path]) => [
    kind,
    JSON.parse(readFileSync(join(root, path), "utf8")),
  ]),
);
export function objectPointers(file, variable, nested = false) {
  const source = ts.createSourceFile(
    file,
    readFileSync(join(root, file), "utf8"),
    ts.ScriptTarget.Latest,
    true,
  );
  const result = new Map();
  function properties(object, prefix) {
    for (const prop of object.properties) {
      const key = prefix + prop.name.text;
      result.set(
        key,
        source.getLineAndCharacterOfPosition(prop.name.getStart()).line + 1,
      );
      if (nested && ts.isObjectLiteralExpression(prop.initializer))
        properties(prop.initializer, key + ".");
    }
  }
  for (const stmt of source.statements)
    if (ts.isVariableStatement(stmt))
      for (const decl of stmt.declarationList.declarations) {
        if (decl.name.getText() !== variable) continue;
        let expr = decl.initializer;
        while (ts.isAsExpression(expr) || ts.isSatisfiesExpression(expr))
          expr = expr.expression;
        properties(expr, "");
      }
  return result;
}
export const slots = objectPointers(g.slots, "appearance");
export const options = objectPointers(g.slots, "componentOptions");
export const copyKeys = objectPointers(g.copy, "copy", true);
