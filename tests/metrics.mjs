import test from "node:test";
import assert from "node:assert/strict";
import { checkOperations } from "../scripts/check-metrics.mjs";

test("new totals and orderings require a method owned by their producer", () => {
  const registry = { sample_count: { 1: { owners: ["getSample"] } } };
  const annotated = "SELECT /* metric:sample_count */ count(*) FROM available";
  assert.deepEqual(checkOperations(annotated, "getSample", registry, true), []);
  for (const query of [
    annotated + " ORDER BY score",
    "SELECT sum(amount) FROM payments",
    "SELECT /* metric:missing */ count(*) FROM available",
  ])
    assert.equal(checkOperations(query, "getSample", registry, true).length, 1);
  assert.equal(
    checkOperations(annotated, "anotherQuery", registry, true).length,
    1,
  );
  assert.equal(
    checkOperations("items.toSorted(compare)", "component", registry, false)
      .length,
    1,
  );
});
