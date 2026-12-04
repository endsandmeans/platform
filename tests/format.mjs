import test from "node:test";
import assert from "node:assert/strict";
import { ESLint } from "eslint";
import { createDisplayFormat, display } from "../apps/web/ui/format.ts";

test("financial displays preserve signed source precision, currencies and unknowns", () => {
  const de = createDisplayFormat("de-DE");
  assert.equal(display.currency("9007199254740993.0100","USD","Undisclosed"), "9,007,199,254,740,993.0100 USD");
  assert.equal(de.currency("-1234.050","EUR","Undisclosed"), "-1.234,050 EUR");
  assert.equal(de.number(31.25), "31,25");
  assert.equal(de.currency(null,"JPY","Undisclosed"), "Undisclosed JPY");
  assert.equal(display.number("-0.000" + "1".repeat(125)), "-0.000" + "1".repeat(125));
  assert.equal(de.statement(["Quoted 1234.50 and $amount · ", {decimal:"1234.50"}, " EUR"], ""), "Quoted 1234.50 and $amount · 1.234,50 EUR");
});

test("partial dates and UTC instants use the precision and locale of the display", () => {
  const de = createDisplayFormat("de-DE");
  assert.equal(display.period(null), null);
  assert.equal(display.period("2024"), "2024");
  assert.equal(display.period("2024-Q2"), "2024-Q2");
  assert.equal(display.period("2024-02"), "2024-02");
  assert.equal(de.period("2024-02-29"), "29.02.2024");
  assert.equal(display.timestamp(new Date("2024-02-28T23:30:11.222-02:00")), "2024-02-29, 01:30:11.222 UTC");
});

test("the actual governance config rejects component-local date and number formatting", async () => {
  const lint = new ESLint();
  for (const snippet of ["value.toISOString()", "value.toFixed(2)", "new Intl.NumberFormat()", "value.toLocaleDateString()", "new Date(value)"]) {
    const [result] = await lint.lintText("export const render = value => " + snippet, {filePath:"apps/web/ui/sample.tsx"});
    assert.ok(result.messages.some(m => m.message.includes("display formatter")), snippet);
  }
});
