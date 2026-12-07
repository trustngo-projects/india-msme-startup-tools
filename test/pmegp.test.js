// PMEGP margin-money subsidy. Rates and caps are pinned to the published guidelines.
// Run: node --test
import assert from "node:assert/strict";
import { test } from "node:test";
import { estimate, CAP, SUBSIDY_RATE, OWN_CONTRIBUTION, EDUCATION_THRESHOLD, LAKH, GUIDELINE_PERIOD } from "../src/pmegp.js";

const base = {
  activity: "manufacturing",
  area: "rural",
  category: "general",
  cost: "20",
  classVIII: "yes",
  newUnit: "yes",
};

test("the rates and caps are the published ones", () => {
  assert.deepEqual(SUBSIDY_RATE, { general: { urban: 0.15, rural: 0.25 }, special: { urban: 0.25, rural: 0.35 } });
  assert.deepEqual(OWN_CONTRIBUTION, { general: 0.1, special: 0.05 });
  assert.equal(CAP.manufacturing, 50 * LAKH);
  assert.equal(CAP.service, 20 * LAKH);
  assert.equal(EDUCATION_THRESHOLD.manufacturing, 10 * LAKH);
});

test("every estimate says which guideline period the rates come from and to check the scheme is open", () => {
  const r = estimate(base);
  assert.ok(r.notes.some((n) => n.includes(GUIDELINE_PERIOD) && /scheme is open/.test(n)));
});

test("an incomplete answer set returns nothing rather than guessing", () => {
  assert.equal(estimate({ ...base, area: "" }), null);
  assert.equal(estimate({ ...base, cost: "" }), null);
  assert.equal(estimate({ ...base, cost: "0" }), null);
});

test("rural general: 25% subsidy, 10% own, the bank lends the rest", () => {
  const r = estimate(base);
  assert.equal(r.eligible, true);
  assert.equal(r.subsidy, 0.25 * 20 * LAKH);
  assert.equal(r.ownContribution, 0.1 * 20 * LAKH);
  assert.equal(r.bankLoan, 20 * LAKH - r.subsidy - r.ownContribution);
});

test("the four rate combinations come out as the guide states them", () => {
  const at = (area, category) => estimate({ ...base, area, category }).rate;
  assert.equal(at("urban", "general"), 0.15);
  assert.equal(at("rural", "general"), 0.25);
  assert.equal(at("urban", "special"), 0.25);
  assert.equal(at("rural", "special"), 0.35);
});

test("special category raises the subsidy and lowers what the applicant puts in", () => {
  const general = estimate(base);
  const special = estimate({ ...base, category: "special" });
  assert.ok(special.subsidy > general.subsidy);
  assert.ok(special.ownContribution < general.ownContribution);
});

test("subsidy stops at the cap, but own contribution is on the whole cost", () => {
  const r = estimate({ ...base, cost: "70" });
  assert.equal(r.subsidisedCost, CAP.manufacturing);
  assert.equal(r.aboveCap, 20 * LAKH);
  assert.equal(r.subsidy, 0.25 * CAP.manufacturing);
  assert.equal(r.ownContribution, 0.1 * 70 * LAKH);
  assert.ok(r.notes.some((n) => /no subsidy is paid/.test(n)));
});

test("the service cap is lower than the manufacturing one", () => {
  const service = estimate({ ...base, activity: "service", cost: "30" });
  assert.equal(service.subsidisedCost, CAP.service);
  assert.equal(service.aboveCap, 10 * LAKH);
});

test("Class VIII is required only above the threshold, and the threshold differs by activity", () => {
  // Manufacturing at ₹10 lakh is on the line, so no education requirement.
  assert.equal(estimate({ ...base, classVIII: "no", cost: "10" }).eligible, true);
  assert.equal(estimate({ ...base, classVIII: "no", cost: "10.5" }).eligible, false);
  // Service bites earlier, at ₹5 lakh.
  assert.equal(estimate({ ...base, activity: "service", classVIII: "no", cost: "5" }).eligible, true);
  assert.equal(estimate({ ...base, activity: "service", classVIII: "no", cost: "6" }).eligible, false);
  assert.equal(EDUCATION_THRESHOLD.service, 5 * LAKH);
});

test("an existing unit is refused, and told about the upgrade loan", () => {
  const r = estimate({ ...base, newUnit: "no" });
  assert.equal(r.eligible, false);
  assert.match(r.blockers[0], /upgrade loan/);
  assert.equal(r.subsidy, 0);
  assert.equal(r.bankLoan, 0);
});

test("both blockers are reported together", () => {
  const r = estimate({ ...base, newUnit: "no", classVIII: "no", cost: "30" });
  assert.equal(r.blockers.length, 2);
});

test("every estimate names the excluded activities and says the bank decides", () => {
  const r = estimate(base);
  assert.ok(r.notes.some((n) => /tobacco/.test(n)));
  assert.ok(r.notes.some((n) => /bank decides the loan/.test(n)));
  assert.ok(r.notes.some((n) => /released to the bank, not to you/.test(n)));
});

test("the three parts add back up to the project cost", () => {
  for (const cost of ["5", "12.5", "20", "49.9", "50"]) {
    const r = estimate({ ...base, cost });
    assert.ok(Math.abs(r.subsidy + r.ownContribution + r.bankLoan - r.cost) < 1, `₹${cost} lakh did not add up`);
  }
});
