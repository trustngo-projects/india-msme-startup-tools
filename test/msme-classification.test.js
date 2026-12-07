// MSME classification under S.O. 1364(E), in force from 1 April 2025. The two rules that produce
// most wrong answers are pinned here: both tests apply, and exports are left out of turnover.
// Run: node --test
import assert from "node:assert/strict";
import { test } from "node:test";
import { classify, bandFor, BANDS } from "../src/msme-classification.js";

const at = (investment, turnover, exports = "") => classify({ investment, turnover, exports });

test("the thresholds are the ones notified in S.O. 1364(E), from 1 April 2025", () => {
  assert.deepEqual(
    BANDS.map((b) => [b.key, b.investment, b.turnover]),
    [["micro", 2.5, 10], ["small", 25, 100], ["medium", 125, 500]],
  );
});

test("an incomplete answer set returns nothing rather than guessing", () => {
  assert.equal(classify({ investment: "", turnover: "5", exports: "" }), null);
  assert.equal(classify({ investment: "1", turnover: "", exports: "" }), null);
});

test("the three bands classify on figures inside both ceilings", () => {
  assert.equal(at("1", "5").category, "micro");
  assert.equal(at("10", "50").category, "small");
  assert.equal(at("100", "400").category, "medium");
  assert.equal(at("200", "900").category, "above");
});

test("the limits are inclusive: exactly on the line stays in the band", () => {
  assert.equal(at("2.5", "10").category, "micro");
  assert.equal(at("25", "100").category, "small");
  assert.equal(at("125", "500").category, "medium");
});

test("crossing EITHER test moves it up, not the better of the two", () => {
  // Tiny investment, large turnover: still small, on turnover alone.
  const byTurnover = at("0.5", "40");
  assert.equal(byTurnover.category, "small");
  assert.deepEqual(byTurnover.driver, ["turnover"]);
  // Heavy plant, almost no sales: still small, on investment alone.
  const byInvestment = at("20", "1");
  assert.equal(byInvestment.category, "small");
  assert.deepEqual(byInvestment.driver, ["investment"]);
});

test("both tests can drive the category together", () => {
  assert.deepEqual(at("20", "40").driver, ["investment", "turnover"]);
});

test("exports are left out of turnover", () => {
  // ₹60 crore of sales, ₹55 crore of it exported: counted turnover is ₹5 crore, so micro.
  const r = at("1", "60", "55");
  assert.equal(r.countedTurnover, 5);
  assert.equal(r.category, "micro");
});

test("the export exclusion reports the category it saved", () => {
  const r = at("1", "60", "55");
  assert.deepEqual(r.exportsSaved, { from: "small", to: "micro" });
  // Where it changes nothing, it says nothing.
  assert.equal(at("1", "5", "1").exportsSaved, null);
  assert.equal(at("1", "5").exportsSaved, null);
});

test("an export figure larger than turnover is treated as a typo, not a negative turnover", () => {
  const r = at("1", "5", "50");
  assert.equal(r.countedTurnover, 0);
  assert.equal(r.category, "micro");
});

test("micro and small are told what they would lose by moving up", () => {
  for (const c of [at("1", "5"), at("10", "50")]) {
    assert.ok(c.notes.some((n) => /delayed-payment/.test(n)));
  }
  assert.ok(!at("100", "400").notes.some((n) => /delayed-payment/.test(n)));
});

test("every answer says that both tests apply", () => {
  for (const c of [at("1", "5"), at("10", "50"), at("100", "400"), at("200", "900")]) {
    assert.ok(c.notes.some((n) => /Both tests apply/.test(n)));
  }
});

test("bandFor is the shared rule, and agrees with the classifier", () => {
  assert.equal(bandFor(0, 0), "micro");
  assert.equal(bandFor(126, 1), "above");
  assert.equal(bandFor(1, 501), "above");
});

test("nonsense or a negative figure is ignored rather than read as zero", () => {
  assert.equal(classify({ investment: "a lot", turnover: "5", exports: "" }), null);
  assert.equal(classify({ investment: "-5", turnover: "5", exports: "" }), null);
});
