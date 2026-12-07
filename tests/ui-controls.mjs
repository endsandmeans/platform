import assert from "node:assert/strict";
import { test } from "node:test";
import { JSDOM } from "jsdom";
import { createElement, act } from "react";
import { renderToStaticMarkup } from "react-dom/server";

const dom = new JSDOM("<main></main>", {
  pretendToBeVisual: true,
  url: "http://localhost/",
});
const win = dom.window;
for (const name of [
  "window",
  "self",
  "document",
  "HTMLElement",
  "SVGElement",
  "Node",
  "Element",
  "MouseEvent",
  "getComputedStyle",
  "requestAnimationFrame",
  "cancelAnimationFrame",
]) {
  Object.defineProperty(globalThis, name, {
    configurable: true,
    value:
      typeof win[name] === "function" && /^[a-z]/.test(name)
        ? win[name].bind(win)
        : win[name],
  });
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
// jsdom has no layout notifications. The zoom library still owns its full
// transform, event and bounds lifecycle for the mounted component below.
globalThis.ResizeObserver = class {
  observe() {}
  unobserve() {}
  disconnect() {}
};
const { createRoot } = await import("react-dom/client");
const { AtlasSearchForm, RelationshipFilterForm } =
  await import("../apps/web/ui/patterns/ResearchForms.tsx");
const { RelationshipGraph } =
  await import("../apps/web/ui/patterns/RelationshipGraph.tsx");
const html = (component) => new JSDOM(renderToStaticMarkup(component)).window;

test("both search placements submit the same query and preserve their scope", () => {
  for (const placement of ["navigation", "results"]) {
    const w = html(
      createElement(AtlasSearchForm, {
        placement,
        params: { q: "Organization 1", category: "funds" },
      }),
    );
    const form = w.document.querySelector("form");
    assert.equal(form.getAttribute("action"), "/search");
    assert.equal(form.method, "get");
    form.querySelector('[data-control="search-query"]').value = "Relay";
    assert.deepEqual(Object.fromEntries(new w.FormData(form)), {
      q: "Relay",
      category: "funds",
    });
    assert.equal(
      form.querySelector('[data-control="submit-atlas-search"]').type,
      "submit",
    );
    w.close();
  }
});

test("network filters submit their named geographic roles and retain focus and depth", () => {
  const w = html(
    createElement(RelationshipFilterForm, {
      action: "/network",
      params: { focus: "one", depth: "2", place: "North", role: "activity" },
      options: [
        { key: "place", value: "North" },
        { key: "role", value: "activity" },
        { key: "role", value: "funding_origin" },
      ],
    }),
  );
  const form = w.document.querySelector("form");
  form.querySelector('[data-control="filter-geographic-role"]').value =
    "funding_origin";
  const fields = Object.fromEntries(new w.FormData(form));
  assert.deepEqual(fields, {
    focus: "one",
    depth: "2",
    category: "",
    place: "North",
    role: "funding_origin",
    from: "",
    to: "",
  });
  assert.equal(form.querySelectorAll("label[for]").length, 5);
  w.close();
});

test("server graph includes named record links and its zoom buttons operate the viewport", async () => {
  const edge = {
    id: "claim",
    subject: "a",
    object: "b",
    src: "A & B <register>",
    dst: "C",
    predicate: "funds",
    classification: "documented",
    challenged: false,
    currency: null,
    amount: null,
  };
  const tree = await RelationshipGraph({ edges: [edge] });
  const w = html(tree);
  const graph = w.document.querySelector("svg");
  assert.ok(graph.getAttribute("viewBox"));
  assert.ok(w.document.querySelector('[data-control="zoom-network-in"]').disabled);
  assert.ok(w.document.querySelector('[data-control="zoom-network-out"]').disabled);
  assert.equal(
    graph
      .querySelector('[data-control="inspect-graph-edge"]')
      .getAttribute("href"),
    "/evidence/claim",
  );
  const node = graph.querySelector('[href="/entity/a"]');
  assert.equal(node.getAttribute("aria-label"), edge.src);
  assert.equal(node.querySelector("text").textContent, edge.src);
  w.close();
  const host = win.document.querySelector("main");
  const root = createRoot(host);
  try {
    await act(() => root.render(tree));
    const button = (name) =>
      host.querySelector('[data-control="zoom-network-' + name + '"]');
    assert.ok(button("out").disabled);
    await act(async () => {
      button("in").click();
      await new Promise((resolve) => setTimeout(resolve, 500));
    });
    assert.equal(button("out").disabled, false);
    const transform = host.querySelector(".react-transform-component").style
      .transform;
    assert.ok(transform && !transform.endsWith("scale(1)"), transform);
    await act(async () => {
      button("out").click();
      await new Promise((resolve) => setTimeout(resolve, 500));
    });
    assert.ok(button("out").disabled);
  } finally {
    await act(() => root.unmount());
  }
});

const { CitedValue } = await import("../apps/web/ui/primitives/Citations.tsx");
const { RecordFields, MetricGroup, RecordList } =
  await import("../apps/web/ui/primitives/ResearchContent.tsx");
const { RelationshipTable } =
  await import("../apps/web/ui/patterns/RelationshipTable.tsx");
const { sourceCitation, calculationCitation } =
  await import("../apps/web/ui/citations.ts");
const citation = (source, assertion) =>
  sourceCitation({
    source_id: source,
    assertion_id: assertion,
    classification: "reported",
  });
test("every independent value has its source or an explicit uncertainty label", () => {
  const first = citation("one", "a"),
    second = citation("two", "b");
  const entries = [
    ["First", "111", first],
    ["Second", "222", second],
    ["Third", "333", null],
  ];
  for (const tree of [
    createElement(MetricGroup, { entries }),
    createElement(RecordFields, { entries }),
    createElement(RecordList, { order: "record_order",
      entries: entries.map(([id, title, citation]) => ({
        id,
        title,
        citation,
      })),
    }),
  ]) {
    const w = html(tree);
    assert.equal(
      w.document.querySelectorAll('[data-ui="SourceMarker"]').length,
      3,
    );
    for (const ref of [first, second])
      assert.ok(w.document.querySelector('a[href="' + ref.href + '"]'));
    assert.match(w.document.body.textContent, /333\s*Unverified/);
    w.close();
  }
  const empty = html(
    createElement(CitedValue, { value: null, citation: null }),
  );
  assert.match(empty.document.body.textContent, /Unknown\s+Unverified/);
  empty.close();
});
test("a shared document marker preserves every contributing assertion locator", () => {
  const entries = [
    ["One", "111", citation("one", "a")],
    ["Two", "222", citation("one", "b")],
  ];
  const edges = ["a", "b"].map((id) => ({
    id,
    source_id: "one",
    assertion_id: id,
    subject: "first",
    object: "last",
    src: "From",
    dst: "To",
    predicate: "funds",
    classification: "reported",
  }));
  for (const tree of [
    createElement(MetricGroup, { entries }),
    createElement(RecordFields, { entries }),
    createElement(RecordList, { order: "record_order",
      entries: entries.map(([id, title, citation]) => ({
        id,
        title,
        citation,
      })),
    }),
    createElement(RelationshipTable, { edges }),
  ]) {
    const w = html(tree),
      links = w.document.querySelectorAll(
        '[data-control="inspect-value-source"]',
      );
    assert.equal(links.length, 1);
    assert.equal(
      new URL(
        links[0].getAttribute("href"),
        "http://localhost",
      ).searchParams.get("assertion"),
      "a,b",
    );
    w.close();
  }
});
test("a partial total exposes the matching records and versioned method", () => {
  const provenance = calculationCitation("internal_known", {
    campaign: "campaign",
    currency: "USD",
  });
  const w = html(
    createElement(CitedValue, { value: "100.00", citation: provenance }),
  );
  const records = w.document
    .querySelector('[data-control="inspect-calculation-records"]')
    .getAttribute("href");
  assert.equal(
    records,
    "/methodology?metric=internal_known&campaign=campaign&currency=USD",
  );
  assert.equal(
    w.document
      .querySelector('[data-control="inspect-calculation-method"]')
      .getAttribute("href"),
    records + "&metric_version=1#calculation-method",
  );
  assert.match(w.document.body.textContent, /Method v1.*Partial/);
  w.close();
});

test("a shortened graph label is part of its full accessible name", async () => {
  const full = "Organization with a long registered name";
  const w = html(
    await RelationshipGraph({
      edges: [
        {
          id: "claim",
          subject: "long",
          object: "other",
          src: full,
          dst: "B",
          predicate: "funds",
        },
      ],
    }),
  );
  const link = w.document.querySelector('a[href="/entity/long"]');
  const visible = link.querySelector("text").textContent;
  assert.notEqual(visible, full);
  assert.ok(link.getAttribute("aria-label").startsWith(visible));
  assert.ok(link.getAttribute("aria-label").includes(full));
  w.close();
});

test("parallel relationships and self-transfers have distinct directed evidence paths", () => {
  const first = { id: "first", subject: "a", object: "b", src: "Alpha", dst: "Beta", predicate: "funds",
    documentation: {sources: [{source_id: "source", period: "2019-Q3", precision: "quarter"}],
      status: "older", age_min_days: 800, age_max_days: 891}
  };
  const edges = [first, { ...first, id: "second" },
    { ...first, id: "loop", object: "a", dst: "Alpha", predicate: "member_of" }];
  const w = html(RelationshipGraph({ edges, highlighted: ["second"] }));
  try {
    const paths = edges.map(edge => w.document.querySelector('[href="/evidence/' + edge.id + '"] path'));
    assert.equal(new Set(paths.map(path => path.getAttribute("d"))).size, 3);
    for (const path of paths) {
      const points = [...path.getAttribute("d").matchAll(/[ML]([-\d.]+),([-\d.]+)/g)].map(m => m.slice(1).map(Number));
      assert.ok(points.length >= 2);
      assert.ok(points.every(([x, y], i) => !i || x === points[i - 1][0] || y === points[i - 1][1]),
        "All connector segments, including self-transfers, must follow an axis");
      assert.ok(w.document.getElementById(path.getAttribute("marker-end").slice(5, -1)));
    }
    for (const path of paths) {
      const link = path.closest("a");
      assert.match(link.textContent, /Last documented 2019-Q3.*Older record/);
      assert.match(link.getAttribute("aria-label"), /2019-Q3/);
    }
    assert.ok(paths[1].closest(".network-path-edge"));
    assert.ok(paths[2].getAttribute("stroke-dasharray"));
  } finally {
    w.close();
  }
});
