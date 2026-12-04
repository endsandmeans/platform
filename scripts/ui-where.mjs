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
