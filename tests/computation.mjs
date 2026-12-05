import assert from "node:assert/strict";
import test from "node:test";
import {
  inspectDependencies,
  inspectProductSource,
} from "../scripts/check-computation.mjs";

test("product code rejects a model SDK, service URL and configurable network call", () => {
  for (const source of [
    'import {generateText} from "ai";',
    'const endpoint = "https://api.openai.com/v1/embeddings";',
    "globalThis.fetch(configuredAddress);",
    'import https from "node:https";',
    "const transport = new WebSocket(destination);",
  ])
    assert.ok(inspectProductSource("page.tsx", source).length, source);
  assert.deepEqual(
    inspectProductSource(
      "query.ts",
      "export const total = rows.reduce((sum, r) => sum + r.count, 0);",
    ),
    [],
  );
});

test("direct and locked runtime packages are checked, development-only packages are separate", () => {
  assert.ok(
    inspectDependencies({ dependencies: { openai: "1" } }, { packages: {} })
      .length,
  );
  assert.ok(
    inspectDependencies(
      {},
      { packages: { "node_modules/sample/node_modules/ollama": {} } },
    ).length,
  );
  assert.deepEqual(
    inspectDependencies(
      {},
      { packages: { "node_modules/ollama": { dev: true } } },
    ),
    [],
  );
});
