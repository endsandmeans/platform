import assert from "node:assert/strict";
import test from "node:test";
import { references } from "../scripts/check-api-contract.mjs";

const contract = { schema: "api", views: { entity: [] }, functions: { "lookup(id uuid)": "text" } };
test("reader queries use v1 objects, local expressions and PostgreSQL builtins", () => {
  assert.deepEqual(references('const query = `WITH items AS (SELECT * FROM api.entity) SELECT api.lookup(i.id) FROM items i`', contract), []);
  for (const sql of ["SELECT * FROM api_v2.entity", "SELECT * FROM api.missing", "SELECT * FROM private_rows", "SELECT core.lookup(id) FROM api.entity", 'SELECT * FROM "core"."entity"']) {
    assert.ok(references("const sql = " + JSON.stringify(sql), contract).length, sql);
  }
  assert.ok(references('const query = `SELECT * FROM ${schema}.entity`', contract).length);
});
