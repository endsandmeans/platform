import assert from "node:assert/strict";
import { test } from "node:test";
import {
  changeBranch,
  expandNetwork,
  readBranches,
} from "../apps/web/lib/networkBranches.ts";

const id = (n) => "00000000-0000-0000-0000-" + String(n).padStart(12, "0");
const edge = (a, b) => ({
  id: a + "-" + b,
  subject: id(a),
  object: id(b),
  src: "Name " + a,
  dst: "Name " + b,
});
const branch = (...nodes) => ({ path: nodes.map(id), pages: 1 });
const focus = id(1);
test("collapsing a branch retains connections supplied by another expanded path", async () => {
  const base = [edge(1, 2), edge(1, 3)];
  const rows = [...base, edge(2, 3), edge(2, 4), edge(3, 4), edge(4, 5)];
  const load = async (root, limit) =>
    rows.filter((e) => [e.subject, e.object].includes(root)).slice(0, limit);
  const requested = [branch(2), branch(3), branch(2, 4), branch(3, 4)];
  const full = await expandNetwork(focus, base, requested, load);
  assert.equal(full.edges.length, 5);
  const surviving = readBranches(changeBranch(full.open, [id(2)], 0));
  const reduced = await expandNetwork(focus, base, surviving, load);
  assert.ok(!reduced.edges.some((e) => e.id === "4-5"));
  assert.ok(reduced.edges.some((e) => e.id === "2-3"));
  assert.deepEqual(
    reduced.open.map((b) => b.path),
    [[id(3)]],
  );
});
test("branches admit visible parents only and bound distances, page sizes and results", async () => {
  const base = [edge(1, 2), edge(2, 3), edge(3, 4)];
  const requests = [
    branch(4),
    branch(99),
    branch(99, 2),
    { ...branch(2), pages: 3 },
  ];
  const calls = [];
  const view = await expandNetwork(
    focus,
    base,
    requests,
    async (root, limit) => {
      calls.push([root, limit]);
      return Array.from({ length: limit }, (_, i) => edge(2, i + 20));
    },
  );
  assert.deepEqual(calls, [[id(2), 25]]);
  assert.equal(view.open.length, 1);
  assert.equal(view.open[0].hasMore, true);
  assert.equal(view.edges.length, 27);
  assert.deepEqual(
    readBranches(id(2) + "." + id(2) + "~1," + id(2) + "~4,nonsense"),
    [],
  );
  const capped = await expandNetwork(
    focus,
    Array.from({ length: 49 }, (_, i) => edge(1, i + 2)),
    [branch(2)],
    async () => [edge(2, 100), edge(2, 101)],
  );
  assert.equal(capped.edges.length, 50);
  assert.equal(capped.limited, true);
});

import {
  findVisiblePath,
  networkDrawing,
} from "../apps/web/lib/networkPath.ts";
test("directed paths retain order, deterministic ties and original transfer evidence", () => {
  const amount = {
    classification: "documented",
    currency: "USD",
    amount: null,
    challenged: false,
  };
  const a = { ...edge(1, 2), ...amount },
    b = { ...edge(2, 4), ...amount },
    c = { ...edge(1, 3), ...amount },
    d = { ...edge(3, 4), ...amount };
  const graph = [
    c,
    d,
    b,
    a,
    edge(4, 1),
    { ...edge(1, 4), ...amount, challenged: true },
  ];
  assert.deepEqual(findVisiblePath(graph, id(1), id(4), "outgoing-transfers"), [
    a,
    b,
  ]);
  assert.deepEqual(findVisiblePath(graph, id(4), id(1), "incoming-transfers"), [
    b,
    a,
  ]);
  assert.deepEqual(
    findVisiblePath(graph, id(4), id(1), "outgoing-transfers"),
    [],
  );
  assert.equal(findVisiblePath(graph, id(1), id(4), "outgoing").length, 1);
  assert.equal(
    findVisiblePath(
      [edge(1, 2), edge(2, 3), edge(3, 4), edge(4, 5)],
      id(1),
      id(5),
      "outgoing",
    ).length,
    0,
  );
  assert.deepEqual(networkDrawing(graph, [a, b], 3), [a, b, c]);
  assert.deepEqual(networkDrawing(graph, [], 2), graph.slice(0, 2));
});

import { selectionTrail, trailDrawingEdges } from "../apps/web/lib/selectionTrail.ts";
test("breadcrumbs admit only connected, visible steps from the anchor", () => {
  const edges = [edge(1,2),edge(2,3),edge(1,4),edge(4,3)];
  const alternate = [id(1),id(4),id(3)];
  assert.deepEqual(selectionTrail(id(1),id(3),edges,alternate.join(".")),alternate);
  assert.deepEqual(selectionTrail(id(1),id(3),edges,[id(1),id(99),id(3)].join(".")),[id(1),id(2),id(3)]);
  assert.deepEqual(selectionTrail(id(1),id(99),edges,""),[id(1)]);
});


test("the drawing retains the selection trail and a separately traced transfer", () => {
  const edges = [edge(1,2), edge(1,3), edge(2,4), edge(3,4)];
  const required = trailDrawingEdges(edges, [id(1),id(3),id(4)], [edges[2]]);
  assert.deepEqual(networkDrawing(edges, required, 3), [edges[2], edges[1], edges[3]]);
});
