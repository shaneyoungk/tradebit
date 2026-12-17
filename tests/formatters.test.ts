import assert from "node:assert/strict";
import test from "node:test";
import { formatChange, formatCurrency, formatPct, formatQty } from "../lib/formatters.ts";

test("shared financial formatters preserve signs and currency", () => {
  assert.equal(formatCurrency(1234567.89), "$1,234,567.89");
  assert.equal(formatCurrency(12345678901.23), "$12,345,678,901.23");
  assert.equal(formatPct(0), "0.00%");
  assert.equal(formatPct(0.004), "0.00%");
  assert.equal(formatPct(-0.01), "−0.01%");
  assert.equal(formatChange(0), "$0.00");
  assert.equal(formatChange(12.34), "+$12.34");
  assert.equal(formatQty(128), "128");
});
