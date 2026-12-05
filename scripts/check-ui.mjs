// ESLint enforces syntax and import policy. This check resolves actual registry owners.
import { themeIssues } from "./theme-policy.mjs";
import { readFileSync, readdirSync } from "node:fs";
import { join, relative } from "node:path";
import ts from "typescript";
import { governance as g } from "../ui-governance.config.mjs";
import { root, owners, slots, copyKeys, options } from "./ui-owners.mjs";
const parsed = ts.readConfigFile(join(root, g.tsconfig), ts.sys.readFile);
const config = ts.parseJsonConfigFileContent(parsed.config, ts.sys, root);
const program = ts.createProgram(config.fileNames, config.options);
const checker = program.getTypeChecker();
const issues = themeIssues(readFileSync(join(root, g.theme), "utf8"));
const used = new Set();
const routes = new Set(Object.values(owners.route));
const rendered = new Set(),
  called = new Set();
for (const dir of g.sourceDirectories)
  for (const entry of readdirSync(join(root, dir), { recursive: true })) {
    const file = join(dir, entry);
    if (/\.(?:css|scss|sass|less)$/.test(file) && file !== g.theme)
      issues.push("Unregistered stylesheet " + file);
  }
const pointer = (kind, name) => kind + "." + name;
function symbol(node) {
  const sym = checker.getSymbolAtLocation(node);
  return sym?.flags & ts.SymbolFlags.Alias
    ? checker.getAliasedSymbol(sym)
    : sym;
}
function values(node) {
  if (ts.isStringLiteralLike(node)) return [node.text];
  const type = checker.getTypeAtLocation(node);
  return (type.isUnion() ? type.types : [type]).map((t) =>
    t.isStringLiteral() ? t.value : null,
  );
}
for (const source of program.getSourceFiles()) {
  const file = relative(root, source.fileName);
  if (
    file.startsWith("..") ||
    file.split("/").some((x) => g.ignore.includes(x)) ||
    source.isDeclarationFile
  )
    continue;
  function fail(node, msg) {
    issues.push(
      file +
        ":" +
        (source.getLineAndCharacterOfPosition(node.getStart()).line + 1) +
        " " +
        msg,
    );
  }
  function register(kind, name, node) {
    if (owners[kind][name] !== file)
      fail(node, "unregistered or misplaced " + pointer(kind, name));
    else used.add(pointer(kind, name));
  }
  function useSlot(node) {
    for (const name of values(node))
      if (!slots.has(name))
        fail(node, "undefined appearance slot " + (name ?? node.getText()));
      else used.add(pointer("slot", name));
  }
  function admittedComponent(expr, seen = new Set()) {
    if (seen.has(expr)) return false;
    seen.add(expr);
    if (ts.isConditionalExpression(expr))
      return (
        admittedComponent(expr.whenTrue, seen) &&
        admittedComponent(expr.whenFalse, seen)
      );
    const sym = symbol(expr),
      origin = sym?.valueDeclaration;
    if (
      origin &&
      owners.component[sym.name] ===
        relative(root, origin.getSourceFile().fileName)
    )
      return true;
    if (routes.has(file)) return false;
    // A React context provider has no DOM or controls of its own. Its JSX children
    // still pass through these ownership checks.
    if (
      origin &&
      ts.isVariableDeclaration(origin) &&
      origin.initializer &&
      ts.isCallExpression(origin.initializer)
    ) {
      const factory = checker.getSymbolAtLocation(origin.initializer.expression)
        ?.declarations?.[0];
      if (
        factory &&
        ts.isImportSpecifier(factory) &&
        (factory.propertyName ?? factory.name).text === "createContext" &&
        factory.parent.parent.parent.moduleSpecifier.text === "react"
      )
        return true;
    }
    const decl = checker.getSymbolAtLocation(expr)?.declarations?.[0];
    if (decl && ts.isImportSpecifier(decl)) {
      const module = decl.parent.parent.parent.moduleSpecifier;
      const path = ts.resolveModuleName(
        module.text,
        source.fileName,
        config.options,
        ts.sys,
      ).resolvedModule?.resolvedFileName;
      if (path && Object.values(g.vendors).includes(relative(root, path)))
        return true;
      return g.vendors[module.text] === file;
    }
    return !!(
      origin &&
      ts.isVariableDeclaration(origin) &&
      origin.initializer &&
      admittedComponent(origin.initializer, seen)
    );
  }
  function visit(node) {
    if (ts.isFunctionDeclaration(node) && node.name) {
      const name = node.name.text;
      if (node.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword)) {
        if (owners.citation[name] === file) register("citation", name, node);
        if (
          file.startsWith(g.queryDirectory) &&
          !g.queryInfrastructure.includes(file)
        ) {
          register("query", name, node);
          if (!node.type || !file.endsWith("/" + name + ".ts"))
            fail(node, "query must declare its result and own its module");
        }
        if (
          file.endsWith(".tsx") &&
          !routes.has(file) &&
          owners.component[name] !== file
        )
          fail(node, "unregistered component " + name);
      }
    }
    if (ts.isCallExpression(node)) {
      const target = symbol(node.expression);
      const origin = target?.valueDeclaration;
      if (origin)
        called.add(
          relative(root, origin.getSourceFile().fileName) + "#" + target.name,
        );
    }
    if (ts.isJsxSpreadAttribute(node)) {
      function registeredAppearance(expr) {
        if (ts.isParenthesizedExpression(expr))
          return registeredAppearance(expr.expression);
        if (ts.isConditionalExpression(expr))
          return (
            registeredAppearance(expr.whenTrue) &&
            registeredAppearance(expr.whenFalse)
          );
        if (ts.isIdentifier(expr) && expr.text === "undefined") return true;
        const base =
          ts.isCallExpression(expr) || ts.isPropertyAccessExpression(expr)
            ? expr.expression
            : null;
        return (
          base &&
          symbol(base)?.declarations?.some(
            (d) => relative(root, d.getSourceFile().fileName) === g.slots,
          )
        );
      }
      if (!registeredAppearance(node.expression))
        fail(node, "spread must resolve to the appearance registry");
    }
    if (
      ts.isCallExpression(node) &&
      symbol(node.expression)?.declarations?.some(
        (d) => relative(root, d.getSourceFile().fileName) === g.slots,
      ) &&
      node.arguments[0]
    )
      useSlot(node.arguments[0]);
    if (
      ts.isPropertyAccessExpression(node) &&
      ts.isIdentifier(node.expression)
    ) {
      const origin = symbol(node.expression)?.valueDeclaration;
      if (origin) {
        const owner = relative(root, origin.getSourceFile().fileName);
        const key = node.name.text;
        if (owner === g.copy) used.add(pointer("copy", key));
        if (
          owner === g.slots &&
          symbol(node.expression)?.name === "appearance" &&
          slots.has(key)
        )
          used.add(pointer("slot", key));
        if (
          owner === g.slots &&
          symbol(node.expression)?.name === "componentOptions" &&
          options.has(key)
        )
          used.add(pointer("option", key));
      }
    }
    if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
      const tag = node.tagName.getText();
      if (/^[A-Z]/.test(tag) && !admittedComponent(node.tagName))
        fail(
          node,
          "JSX requires a registered component or maintained adapter: " + tag,
        );
    }
    if (ts.isJsxAttribute(node) || ts.isPropertyAssignment(node)) {
      const name = node.name.text,
        v = node.initializer;
      const expr = v && ts.isJsxExpression(v) ? v.expression : v;
      if (name === "data-slot" && expr && file !== g.slots) useSlot(expr);
      if (expr && ["control", "data-control", "data-ui"].includes(name)) {
        const kind = name === "data-ui" ? "component" : "control";
        if (ts.isStringLiteral(expr)) {
          register(kind, expr.text, expr);
          if (kind === "component") rendered.add(expr.text);
        } else if (
          ts.isConditionalExpression(expr) &&
          ts.isStringLiteral(expr.whenTrue) &&
          ts.isStringLiteral(expr.whenFalse)
        ) {
          register(kind, expr.whenTrue.text, expr.whenTrue);
          register(kind, expr.whenFalse.text, expr.whenFalse);
        } else if (ts.isJsxAttribute(node) && expr)
          for (const key of values(expr))
            if (!key || !owners[kind][key])
              fail(expr, "unregistered dynamic " + kind);
      }
    }
    ts.forEachChild(node, visit);
  }
  if (
    file.startsWith(g.routeDirectory) &&
    g.routeModuleSuffixes.some((suffix) => file.endsWith(suffix)) &&
    !routes.has(file)
  )
    fail(source, "unregistered route");
  if (routes.has(file) && file.endsWith("/page.tsx")) {
    const framed = source.statements.some((statement) => {
      if (
        !ts.isExportAssignment(statement) ||
        !ts.isCallExpression(statement.expression)
      )
        return false;
      const frame = symbol(statement.expression.expression);
      return (
        frame?.name === "publishedPage" &&
        frame.valueDeclaration &&
        relative(root, frame.valueDeclaration.getSourceFile().fileName) ===
          g.publishedPage
      );
    });
    if (!framed)
      fail(
        source,
        "Research pages require the shared publication snapshot and citation frame",
      );
  }
  if (routes.has(file))
    used.add(
      pointer(
        "route",
        Object.keys(owners.route).find((k) => owners.route[k] === file),
      ),
    );
  if (
    file.startsWith(g.queryDirectory) &&
    !g.queryInfrastructure.includes(file)
  ) {
    const exports = checker
      .getExportsOfModule(checker.getSymbolAtLocation(source))
      .filter((s) => s.flags & ts.SymbolFlags.Value);
    if (exports.length !== 1 || owners.query[exports[0].name] !== file)
      fail(source, "query modules require one registered function");
  }
  visit(source);
}
for (const [kind, map] of Object.entries(owners))
  for (const [key, file] of Object.entries(map)) {
    if (!used.has(pointer(kind, key)))
      issues.push(file + " stale " + pointer(kind, key));
    if (kind === "component" && !rendered.has(key))
      issues.push(file + " missing rendered pointer " + key);
    if (["query", "citation"].includes(kind) && !called.has(file + "#" + key))
      issues.push(file + " unused " + kind + " " + key);
  }
for (const [kind, map] of [
  ["slot", slots],
  ["option", options],
  ["copy", copyKeys],
])
  for (const key of map.keys())
    if (!key.includes(".") && !used.has(pointer(kind, key)))
      issues.push("Unused " + pointer(kind, key));
if (issues.length) {
  console.error(issues.join("\n"));
  process.exitCode = 1;
} else console.log("UI registries verified (" + used.size + " pointers).");
