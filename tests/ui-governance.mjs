// Exercise actual ESLint configuration against source text without changing the app.
import assert from "node:assert/strict";
import test from "node:test";
import { ESLint } from "eslint";
const lint = new ESLint();
test("routes reject local markup, appearance, copy, SQL and database access", async () => {
  for (const source of [
    'export default () => <a href="/">Home</a>',
    "export default () => <input />",
    "export default () => <ResearchPage style={{}}/>",
    'export default () => <ResearchPage title="Headline"/>',
    'export default () => <ResearchPage>{"Headline"}</ResearchPage>',
    'const label="Header"; export default ()=><ResearchPage>{label}</ResearchPage>',
    "export default () => <ResearchPage>{`Count ${1}`}</ResearchPage>",
    'export const statement="SELECT 1"',
    "export const statement=`SELECT * FROM api.source`",
    'import {rows} from "../../lib/queries/client"',
    'import {Pool} from "pg"',
    'const query=import("../../lib/queries/client")',
    'import Nav from "react-bootstrap/Nav"',
  ]) {
    const [result] = await lint.lintText(source, {
      filePath: "apps/web/app/page.tsx",
    });
    assert.ok(result.errorCount, source);
  }
});

import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { resolve, join } from "node:path";
import { governance as g } from "../ui-governance.config.mjs";
test("a slot definition cannot count itself as a consumer", () => {
  const scratch = resolve(".scratch/governance-tests");
  mkdirSync(scratch, { recursive: true });
  const fixture = mkdtempSync(join(scratch, "slots-"));
  const web = join(fixture, g.root);
  const write = (path, content) => writeFileSync(join(web, path), content);
  const check = () =>
    spawnSync(process.execPath, [resolve("scripts/check-ui.mjs")], {
      cwd: fixture,
      encoding: "utf8",
    });
  try {
    for (const path of g.sourceDirectories)
      mkdirSync(join(web, path), { recursive: true });
    for (const path of Object.values(g.registries)) write(path, "{}");
    write(
      g.tsconfig,
      JSON.stringify({
        compilerOptions: { jsx: "preserve", types: [] },
        include: ["ui"],
      }),
    );
    write(g.theme, "");
    write(g.copy, "export const copy={}");
    write(
      g.slots,
      'export const appearance={title:""}; export const componentOptions={}; export function slot(name:keyof typeof appearance){return {"data-slot":name}}',
    );
    write("ui/example.tsx", 'const node=<div data-slot="title"/>');
    assert.equal(check().status, 0);
    write("ui/example.tsx", 'const node=<div data-slot="unknown"/>');
    const result = check();
    assert.equal(result.status, 1);
    assert.match(result.stderr, /Unused slot.title/);
    assert.match(result.stderr, /undefined appearance slot unknown/);
  } finally {
    rmSync(fixture, { recursive: true, force: true });
  }
});

test("documented and migrated lookups resolve to the source line controlling the value", () => {
  function lookup(pointer) {
    const args = ["scripts/ui-where.mjs"];
    if (pointer) args.push(pointer);
    const run = spawnSync(process.execPath, args, { encoding: "utf8" });
    assert.equal(run.status, 0, run.stderr);
    return run.stdout.trim().split("\n");
  }

  const catalog = new Map();
  const files = new Map();
  function sourceLine(path, number) {
    if (!files.has(path)) files.set(path, readFileSync(path, "utf8").split("\n"));
    return files.get(path)[Number(number) - 1];
  }
  for (const line of lookup()) {
    const match = /^(\S+)  (\S+)  (.+):([1-9]\d*)$/.exec(line);
    assert.ok(match, line);
    const [, kind, name, path, number] = match;
    catalog.set(kind + "." + name, line);
    assert.ok(sourceLine(path, number)?.trim(), line);
  }

  const documented = new Set();
  for (const file of ["README.md", "docs/ui-governance.md"]) {
    for (const match of readFileSync(file, "utf8").matchAll(/npm run ui:where -- ([\w.-]+)/g))
      if (match[1] !== "NAME") documented.add(match[1]);
  }
  for (const pointer of documented) assert.ok(lookup(pointer).length, pointer);
  for (const [group, { field, ids }] of Object.entries(g.migratedMetricCopy)) {
    for (const id of ids) assert.ok(catalog.has("metric." + id + "." + field), group + "." + id);
    assert.deepEqual(lookup("copy." + group + "." + ids[0]), [catalog.get("metric." + ids[0] + "." + field)]);
  }

  const [path, number] = catalog.get("query.withReaderSnapshot").split("  ").at(-1).split(":");
  assert.match(sourceLine(path, number), /function withReaderSnapshot</);
});


import { themeIssues } from "../scripts/theme-policy.mjs";
test("theme roles and both shape tokens own component presentation", () => {
  assert.deepEqual(themeIssues('$em-light: ("ink": #485266);\n$em-dark: ("ink": #eef0f4);\na {border-radius: 0 var(--em-radius-sm); color: var(--em-ink)}'), []);
  for (const rule of ["color: #fff", "fill: url('a%23485266')", "box-shadow: 0 0 rgba(0,0,0,.4)",
    "border-radius: 999px", "border-top-left-radius: 2em", "rx: 5px"])
    assert.ok(themeIssues("a { " + rule + " }").length, rule);
});
