// Each mathematical operation in a reader query names the registry item it implements.
import { execFileSync, spawnSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { resolve, relative, join } from "node:path";
import { isDeepStrictEqual } from "node:util";
import { governance } from "../ui-governance.config.mjs";

const root = resolve(governance.root);
const read = (path) => JSON.parse(readFileSync(path, "utf8"));
const sqlOperation =
  /\b(?:order\s+by\b|(?:sum|count|min|max|avg|rank|dense_rank|row_number|percentile_cont|percentile_disc)\s*\()/gi;
const jsOperation = /\.(?:sort|toSorted|reduce|reduceRight)\s*\(/g;

export function checkOperations(source, owner, registry, isQuery) {
  const issues = [];
  for (const pattern of isQuery ? [sqlOperation, jsOperation] : [jsOperation]) {
    for (const match of source.matchAll(pattern)) {
      const marker = /\/\*\s*metric:([a-z0-9_,]+)\s*\*\/\s*$/.exec(
        source.slice(0, match.index),
      );
      const keys = marker?.[1].split(",") ?? [];
      if (
        !keys.length ||
        keys.some((key) => {
          if (!Object.hasOwn(registry, key)) return true;
          const versions = registry[key];
          const current =
            versions[Math.max(...Object.keys(versions).map(Number))];
          return !current?.owners.includes(owner);
        })
      )
        issues.push(
          owner +
            ":" +
            source.slice(0, match.index).split("\n").length +
            " unregistered " +
            match[0].trim(),
        );
    }
  }
  return issues;
}
export function checkPublishedVersions(registry, published) {
  return Object.entries(published).flatMap(([metric, versions]) =>
    Object.entries(versions).flatMap(([version, definition]) =>
      isDeepStrictEqual(registry[metric]?.[version], definition)
        ? []
        : [`Published metric version changed or removed: ${metric} v${version}`],
    ),
  );
}

function files(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    return entry.isDirectory()
      ? files(path)
      : /\.tsx?$/.test(entry.name)
        ? [path]
        : [];
  });
}
function main() {
  const registry = read(join(root, governance.metricRegistry));
  const queries = read(join(root, governance.registries.query));
  const sourceFiles = governance.sourceDirectories.flatMap((dir) =>
    files(join(root, dir)),
  );
  const sources = new Set(sourceFiles.map((path) => relative(root, path)));
  const publishedRef = "origin/main";
  const hasPublishedRegistry = spawnSync("git", ["rev-parse", "--verify", publishedRef], {
    cwd: root,
    stdio: "ignore",
  }).status === 0;
  const issues = hasPublishedRegistry ? checkPublishedVersions(registry, JSON.parse(execFileSync(
    "git", ["show", `${publishedRef}:./${governance.metricRegistry}`], { cwd: root, encoding: "utf8" },
  ))) : [];
  for (const [id, versions] of Object.entries(registry)) {
    if (!/^[a-z][a-z0-9_]*$/.test(id) || !Object.keys(versions).length)
      issues.push("Invalid metric " + id);
    for (const [version, entry] of Object.entries(versions)) {
      if (
        !/^[1-9][0-9]*$/.test(version) ||
        !["ranking", "count", "amount", "order"].includes(entry.kind) ||
        ![
          "name",
          "definition",
          "formula",
          "inclusion",
          "limitations",
          "methodologyVersion",
        ].every((key) => typeof entry[key] === "string" && entry[key].trim()) ||
        !Array.isArray(entry.owners) ||
        !entry.owners.length ||
        entry.owners.some(
          (owner) => !Object.hasOwn(queries, owner) && !sources.has(owner),
        )
      )
        issues.push(
          "Incomplete metric or missing implementation: " + id + " v" + version,
        );
    }
  }
  for (const path of sourceFiles) {
    const file = relative(root, path);
    const name = Object.keys(queries).find((key) => queries[key] === file);
    issues.push(
      ...checkOperations(
        readFileSync(path, "utf8"),
        name || file,
        registry,
        Boolean(name),
      ),
    );
  }
  if (issues.length) {
    console.error(issues.join("\n"));
    process.exitCode = 1;
  } else
    console.log(
      Object.keys(registry).length +
        " versioned metric and ordering definitions verified",
    );
}
if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
)
  main();
