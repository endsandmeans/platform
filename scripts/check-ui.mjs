// Check the actual TSX tree and the registries used to inspect the running app.
import { readFileSync, readdirSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import ts from "typescript";

const root = resolve("apps/web");
const read = (path) => readFileSync(join(root, path), "utf8");
const componentOwners = JSON.parse(read("ui/component-owners.json"));
const controlOwners = JSON.parse(read("ui/control-owners.json"));
const seenComponents = new Set(),
  seenControls = new Set(),
  issues = [];
const governedFiles = new Set(Object.values(componentOwners));
const report = (file, message) => issues.push(file + ": " + message);
const files = (dir) =>
  readdirSync(join(root, dir), { withFileTypes: true }).flatMap((e) => {
    const path = join(dir, e.name);
    if ([".next", "node_modules"].includes(e.name)) return [];
    return e.isDirectory() ? files(path) : [path];
  });
function register(file, name, owners, seen) {
  if (owners[name] !== file)
    report(file, `unregistered or misplaced pointer "${name}"`);
  else seen.add(name);
}
const config = ts.readConfigFile(join(root, "tsconfig.json"), ts.sys.readFile);
const options = ts.parseJsonConfigFileContent(
  config.config,
  ts.sys,
  root,
).options;
const program = ts.createProgram(
  ts.parseJsonConfigFileContent(config.config, ts.sys, root).fileNames,
  options,
);
const checker = program.getTypeChecker();
const allowedVendors = {
  "react-bootstrap/": "ui/primitives/bootstrap.ts",
  "@viz-js/viz": "ui/patterns/RelationshipGraph.tsx",
  "sanitize-html": "ui/patterns/RelationshipGraph.tsx",
  "react-zoom-pan-pinch": "ui/patterns/RelationshipGraphViewport.tsx",
};
for (const file of files("")) {
  if (file === "next.config.mjs") continue;
  if (/\.(css|scss|sass|less)$/.test(file) && file !== "ui/theme.scss")
    report(file, "use the shared theme");
  if (/\.(jsx|js|mjs|cjs)$/.test(file))
    report(file, "keep application modules in the checked TypeScript tree");
  const source = program.getSourceFile(join(root, file));
  if (!source || !/\.tsx?$/.test(file)) continue;
  function visit(node) {
    const reject = (message) =>
      report(
        file +
          ":" +
          (source.getLineAndCharacterOfPosition(node.getStart()).line + 1),
        message,
      );
    if (ts.isStringLiteral(node)) {
      const value = node.text;
      if (Object.hasOwn(controlOwners, value))
        register(file, value, controlOwners, seenControls);
    }
    if (ts.isImportDeclaration(node)) {
      const spec = node.moduleSpecifier.text;
      for (const [vendor, owner] of Object.entries(allowedVendors))
        if (spec.startsWith(vendor) && file !== owner)
          reject("import the governed adapter in " + owner);
      if (
        /\.(css|scss|sass|less)$/.test(spec) &&
        !(file === "app/layout.tsx" && spec === "../ui/theme.scss")
      )
        reject("unregistered stylesheet import");
    }
    if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
      const tag = node.tagName.getText(source);
      const attrs = new Map(
        node.attributes.properties
          .filter(ts.isJsxAttribute)
          .map((a) => [a.name.getText(source), a.initializer]),
      );
      const route = !governedFiles.has(file);
      const doc = file === "app/layout.tsx" && ["html", "body"].includes(tag);
      if (route && !doc) {
        let symbol = checker.getSymbolAtLocation(node.tagName);
        if (symbol?.flags & ts.SymbolFlags.Alias)
          symbol = checker.getAliasedSymbol(symbol);
        const origin = symbol?.declarations?.[0]?.getSourceFile().fileName;
        const owner = origin && relative(root, origin);
        if (
          !(
            (Object.hasOwn(componentOwners, tag) &&
              componentOwners[tag] === owner) ||
            (tag === "RecordProfile" && owner === "app/RecordProfile.tsx")
          )
        )
          reject("compose a registered UI component instead of " + tag);
      }
      for (const name of [
        "style",
        "className",
        "css",
        "sx",
        "variant",
        "size",
        "bsPrefix",
      ])
        if (attrs.has(name))
          reject("use a named appearance slot instead of " + name);
      for (const attr of node.attributes.properties.filter(
        ts.isJsxSpreadAttribute,
      )) {
        // Only appearance.ts may supply presentation attributes via a spread.
        function fromAppearance(expr) {
          if (ts.isParenthesizedExpression(expr))
            return fromAppearance(expr.expression);
          if (ts.isConditionalExpression(expr))
            return (
              fromAppearance(expr.whenTrue) && fromAppearance(expr.whenFalse)
            );
          if (ts.isIdentifier(expr) && expr.text === "undefined") return true;
          const sourceSymbol = ts.isCallExpression(expr)
            ? expr.expression
            : ts.isPropertyAccessExpression(expr)
              ? expr.expression
              : undefined;
          if (!sourceSymbol) return false;
          let sym = checker.getSymbolAtLocation(sourceSymbol);
          if (sym?.flags & ts.SymbolFlags.Alias)
            sym = checker.getAliasedSymbol(sym);
          return sym?.declarations?.some(
            (d) =>
              relative(root, d.getSourceFile().fileName) === "ui/appearance.ts",
          );
        }
        if (route || !fromAppearance(attr.expression))
          reject("use an appearance slot or explicit properties");
      }
      if (tag === "a" && file !== componentOwners.ResearchLink)
        reject("use ResearchLink");
      if (
        /^[a-z]/.test(tag) &&
        (attrs.has("onClick") ||
          attrs.has("onKeyDown") ||
          attrs.get("role")?.text === "button")
      )
        reject("use the maintained interactive primitive");
      if (
        attrs.has("dangerouslySetInnerHTML") &&
        file !== "ui/patterns/RelationshipGraphViewport.tsx"
      )
        reject("raw markup is reserved for the sanitized graph");
      if (["button", "select", "textarea", "svg", "canvas"].includes(tag))
        reject("use the maintained control or graph adapter");
      if (
        tag === "input" &&
        !(
          file === "ui/patterns/ResearchForms.tsx" &&
          attrs.get("type")?.text === "hidden"
        )
      )
        reject("use FormControl");
      if (
        ["a", "Button", "FormControl", "FormSelect"].includes(tag) &&
        !attrs.has("data-control")
      )
        reject("interactive element needs a control pointer");
      for (const name of ["control", "data-control", "data-ui"]) {
        const value = attrs.get(name);
        if (value && ts.isStringLiteral(value)) {
          if (name === "data-ui")
            register(file, value.text, componentOwners, seenComponents);
          else register(file, value.text, controlOwners, seenControls);
        }
      }
    }
    ts.forEachChild(node, visit);
  }
  visit(source);
}
for (const [owners, seen] of [
  [componentOwners, seenComponents],
  [controlOwners, seenControls],
]) {
  for (const name of Object.keys(owners))
    if (!seen.has(name)) report(owners[name], "stale pointer " + name);
}
if (issues.length) {
  console.error(issues.join("\n"));
  process.exitCode = 1;
} else
  console.log(
    `UI governance passed: ${seenComponents.size} components and ${seenControls.size} control owners.`,
  );
