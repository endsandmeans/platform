// The permanent specification is maintained as docs/spec.json. docs/spec.md is its rendered companion.
//   node scripts/spec.mjs import        Build spec.json from spec.md (one-time migration).
//   node scripts/spec.mjs render        Write spec.md from spec.json.
//   node scripts/spec.mjs check         Fail if spec.md differs from the rendering or a note reference is invalid.
//   node scripts/spec.mjs changed [ref] Fail if site files changed since ref without a spec.json change.
//   node scripts/spec.mjs supplement    Render the local companion document, when present, to Markdown.
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";

const JSON_PATH = "docs/spec.json";
const MD_PATH = "docs/spec.md";
// A gitignored companion document holds the material behind each note. Absent in CI.
const SUPPLEMENT_PATH = ".local/supplement.json";
const SITE_PATHS = ["apps/", "ingestion/", "migrations/", "scripts/", "governance/", "tests/", "Makefile", "package.json"];

const slug = (text) => text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

function parseHeading(line) {
  const match = /^(#{1,2}) (.*)$/.exec(line);
  if (!match) return null;
  const level = match[1].length;
  const numbered = /^(\d+)\. (.*)$/.exec(match[2]);
  return { level, number: numbered ? numbered[1] : null, title: numbered ? numbered[2] : match[2] };
}

function importMarkdown(markdown) {
  const nodes = [];
  let current = null;
  let parentId = null;
  const body = [];
  const flush = () => {
    if (!current) return;
    const text = body.join("\n").replace(/^\n+|\n+$/g, "");
    current.blocks = text ? text.split(/\n{2,}/).map((block) => ({ text: block })) : [];
    nodes.push(current);
    body.length = 0;
  };
  for (const line of markdown.replace(/\n+$/, "").split("\n")) {
    const heading = parseHeading(line);
    if (heading) {
      flush();
      const id = heading.level === 1
        ? (heading.number ? "s" + heading.number : slug(heading.title))
        : (parentId ?? "top") + "." + slug(heading.title);
      if (heading.level === 1) parentId = id;
      current = { id, ...heading };
      if (!current.number) delete current.number;
    } else body.push(line);
  }
  flush();
  return {
    format: "ends-and-means.spec/1",
    notice: "Edit this file, then run `node scripts/spec.mjs render`. docs/spec.md is generated.",
    noteLabel: "Supplement",
    revisions: [],
    nodes,
  };
}

function renderBlock(block, label) {
  if (!block.notes?.length) return block.text;
  const lines = block.text.split("\n");
  for (const note of block.notes) {
    const at = note.line ?? lines.length - 1;
    lines[at] += " [" + label + " §" + note.ref + "]";
  }
  return lines.join("\n");
}

function render(spec) {
  const out = ["<!-- Generated from docs/spec.json by `node scripts/spec.mjs render`. Edit the JSON, not this file. -->", ""];
  for (const node of spec.nodes) {
    out.push("#".repeat(node.level) + " " + (node.number ? node.number + ". " : "") + node.title);
    if (node.blocks.length) out.push("", node.blocks.map((b) => renderBlock(b, spec.noteLabel)).join("\n\n"));
    out.push("");
  }
  return out.join("\n").replace(/\n+$/, "") + "\n";
}

function check(spec) {
  const problems = [];
  if (spec.format !== "ends-and-means.spec/1") problems.push("Unknown spec format");
  const ids = new Set();
  const refs = new Map();
  for (const node of spec.nodes) {
    if (ids.has(node.id)) problems.push("Duplicate node id " + node.id);
    ids.add(node.id);
    node.blocks.forEach((block, index) => {
      for (const note of block.notes ?? []) {
        if (typeof note.ref !== "string" || !/^\d+$/.test(note.ref)) problems.push(node.id + " block " + index + ": note references must be numbers");
        if (note.line !== undefined && !(Number.isInteger(note.line) && note.line >= 0 && note.line < block.text.split("\n").length))
          problems.push(node.id + " block " + index + ": note line out of range");
        refs.set(String(note.ref), [...(refs.get(String(note.ref)) ?? []), node.id]);
      }
    });
  }
  if (!existsSync(MD_PATH) || readFileSync(MD_PATH, "utf8") !== render(spec))
    problems.push(MD_PATH + " is out of date. Run `node scripts/spec.mjs render`.");
  if (existsSync(SUPPLEMENT_PATH)) {
    const supplement = JSON.parse(readFileSync(SUPPLEMENT_PATH, "utf8"));
    const items = new Map(supplement.items.map((item) => [String(item.section), item]));
    for (const [ref, where] of refs)
      if (!items.has(ref)) problems.push("Note §" + ref + " in " + where.join(", ") + " has no supplement entry");
    for (const [ref, item] of items)
      for (const id of item.locations ?? [])
        if (!ids.has(id)) problems.push("Supplement §" + ref + " points to missing spec node " + id);
  }
  return problems;
}

function changed(base) {
  const run = (args) => execFileSync("git", args, { encoding: "utf8" }).split("\n").filter(Boolean);
  try {
    run(["rev-parse", "--verify", base]);
  } catch {
    return ["Missing specification comparison ref " + base];
  }
  const files = new Set([
    ...run(["diff", "--name-only", base + "...HEAD"]),
    ...run(["diff", "--name-only", "HEAD"]),
    ...run(["ls-files", "--others", "--exclude-standard"]),
  ]);
  const local = new Set([...run(["diff", "--name-only", "HEAD"]), ...run(["ls-files", "--others", "--exclude-standard"])]);
  const isSite = file => SITE_PATHS.some(path => file === path || file.startsWith(path));
  if ([...local].some(isSite) && !local.has(JSON_PATH))
    return ["Working site changes require a docs/spec.json update."];
  for (const commit of run(["rev-list", "--first-parent", base + "..HEAD"])) {
    const previous = commit + "^1";
    // Apply the per-commit rule from the introduction of the JSON specification.
    if (!run(["ls-tree", previous, "--", JSON_PATH]).length) continue;
    const changedFiles = run(["diff", "--name-only", previous, commit]);
    if (changedFiles.some(isSite) && !changedFiles.includes(JSON_PATH))
      return ["Site commit " + commit + " requires a docs/spec.json update."];
  }
  const site = [...files].filter((f) => SITE_PATHS.some((p) => f === p || f.startsWith(p)));
  if (site.length && !files.has(JSON_PATH))
    return ["Site files changed without a docs/spec.json update (add a revisions entry at minimum): " + site.slice(0, 8).join(", ") + (site.length > 8 ? " …" : "")];
  return [];
}

function renderSupplement(supplement) {
  const out = ["<!-- Generated from " + SUPPLEMENT_PATH + ". Keep both files out of version control. -->", "", "# " + supplement.title, ""];
  if (supplement.preface) out.push(supplement.preface, "");
  for (const item of supplement.items) {
    out.push("## §" + item.section + " " + item.title, "");
    out.push("**Status:** " + item.status + " · **Review before:** " + item.trigger, "");
    out.push("**Locations:** " + (item.locations.length ? item.locations.join(", ") : "pending spec text") + "", "");
    for (const [label, key] of [["Concern", "concern"], ["Reasoning", "reasoning"]]) if (item[key]) out.push("**" + label + ":** " + item[key], "");
    if (item.questions?.length) out.push("**Questions for counsel:**", "", ...item.questions.map((q) => "- " + q), "");
    if (item.sources?.length) out.push("**Sources:**", "", ...item.sources.map((s) => "- " + s), "");
  }
  return out.join("\n").replace(/\n+$/, "") + "\n";
}

const [command, argument] = process.argv.slice(2);
if (command === "supplement") {
  if (!existsSync(SUPPLEMENT_PATH)) console.log("No local companion document.");
  else writeFileSync(SUPPLEMENT_PATH.replace(/json$/, "md"), renderSupplement(JSON.parse(readFileSync(SUPPLEMENT_PATH, "utf8"))));
} else if (command === "import") {
  writeFileSync(JSON_PATH, JSON.stringify(importMarkdown(readFileSync(MD_PATH, "utf8")), null, 2) + "\n");
} else if (command === "render") {
  writeFileSync(MD_PATH, render(JSON.parse(readFileSync(JSON_PATH, "utf8"))));
} else if (command === "check" || command === "changed") {
  const problems = command === "check"
    ? check(JSON.parse(readFileSync(JSON_PATH, "utf8")))
    : changed(argument ?? "origin/main");
  if (problems.length) {
    console.error(problems.join("\n"));
    process.exitCode = 1;
  } else console.log(command === "check" ? "Specification and companion verified." : "Specification maintained with site changes.");
} else {
  console.error("Usage: node scripts/spec.mjs import|render|check|changed [base]");
  process.exitCode = 2;
}
