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
const { AtlasSearchForm, RelationshipFilterForm } = await import(
  "../apps/web/ui/patterns/ResearchForms.tsx"
);
const { RelationshipGraph } = await import(
  "../apps/web/ui/patterns/RelationshipGraph.tsx"
);
const html = (component) => new JSDOM(renderToStaticMarkup(component)).window;

test("both search placements submit the same query and preserve their scope", () => {
  for (const placement of ["navigation", "results"]) {
    const w = html(
      createElement(AtlasSearchForm, {
        placement,
        params: { q: "Orvindle", category: "funds" },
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
