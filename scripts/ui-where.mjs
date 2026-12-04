// Resolve the same names that appear on rendered elements and in the owner maps.
import { readFileSync } from "node:fs";
import { appearance, componentOptions } from "../apps/web/ui/appearance.ts";
const root = "apps/web/";
const owners = (name) =>
  JSON.parse(readFileSync(root + "ui/" + name + "-owners.json", "utf8"));
const components = owners("component"),
  controls = owners("control");
const index = new Map();
for (const [type, items] of [
  ["data-control", controls],
  ["data-ui", components],
]) {
  for (const [name, file] of Object.entries(items))
    index.set(name, [type, file]);
}
for (const name of Object.keys(appearance))
  index.set(name, ["data-slot", "ui/appearance.ts"]);
for (const name of Object.keys(componentOptions))
  index.set(name, ["component option", "ui/appearance.ts"]);
const name = process.argv[2];
if (!name) {
  for (const [id, [type, file]] of index)
    console.log(`${type}  ${id}  ${root}${file}`);
} else if (!index.has(name)) {
  console.error(`Unknown UI pointer: ${name}`);
  process.exitCode = 1;
} else {
  const [type, file] = index.get(name);
  const lines = readFileSync(root + file, "utf8").split("\n");
  const line = lines.findIndex(
    (s) =>
      s.includes('"' + name + '"') ||
      s.includes(name + ":") ||
      s.includes("function " + name + "("),
  );
  console.log(
    `${type}  ${name}\n${root}${file}${line < 0 ? "" : ":" + String(line + 1)}`,
  );
}
