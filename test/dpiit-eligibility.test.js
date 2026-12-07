// DPIIT startup recognition under G.S.R. 108(E) of 4 February 2026. The figures that changed in
// that notification are the ones much writing still has wrong, so they are pinned here.
// Run: node --test
import assert from "node:assert/strict";
import { test } from "node:test";
import { decide, ageLimitDate, AGE_YEARS, DEEP_TECH_AGE_YEARS, TURNOVER_CRORE, DEEP_TECH_TURNOVER_CRORE } from "../src/dpiit-eligibility.js";

const TODAY = new Date("2026-11-20T00:00:00Z");
const ok = {
  entity: "pvtltd",
  incorporatedOn: "2022-04-01",
  deepTech: "no",
  turnoverWithin: "yes",
  innovative: "yes",
  splitting: "no",
};

test("the figures are the ones in G.S.R. 108(E) of 4 February 2026", () => {
  assert.equal(AGE_YEARS, 10);
  assert.equal(DEEP_TECH_AGE_YEARS, 20);
  assert.equal(TURNOVER_CRORE, 200);
  assert.equal(DEEP_TECH_TURNOVER_CRORE, 300);
});

test("an incomplete answer set returns nothing rather than guessing", () => {
  assert.equal(decide({ ...ok, entity: "" }, TODAY), null);
  assert.equal(decide({ ...ok, innovative: "" }, TODAY), null);
});

test("a company meeting every test qualifies, and is told its last date", () => {
  const v = decide(ok, TODAY);
  assert.equal(v.tone, "yes");
  assert.equal(v.blockers.length, 0);
  assert.equal(v.eligibleUntil, "2032-04-01");
});

test("all four recognised forms qualify; a proprietorship does not", () => {
  for (const entity of ["pvtltd", "llp", "partnership", "cooperative"]) {
    assert.equal(decide({ ...ok, entity }, TODAY).tone, "yes", `${entity} was refused`);
  }
  const sole = decide({ ...ok, entity: "proprietorship" }, TODAY);
  assert.equal(sole.tone, "no");
  assert.match(sole.blockers[0], /proprietorship is none of these/);
});

test("an unregistered business is not yet, not no", () => {
  const v = decide({ ...ok, entity: "notregistered" }, TODAY);
  assert.equal(v.tone, "not-yet");
});

test("past ten years is refused, and the date it closed is given", () => {
  const v = decide({ ...ok, incorporatedOn: "2014-06-30" }, TODAY);
  assert.equal(v.tone, "no");
  assert.match(v.blockers[0], /30 June 2024/);
  assert.equal(v.eligibleUntil, undefined);
});

test("Deep Tech gets twenty years, so the same date that fails without it passes with it", () => {
  const old = { ...ok, incorporatedOn: "2014-06-30" };
  assert.equal(decide(old, TODAY).tone, "no");
  const deep = decide({ ...old, deepTech: "yes" }, TODAY);
  assert.equal(deep.tone, "yes");
  assert.equal(deep.eligibleUntil, "2034-06-30");
});

test("the turnover blocker quotes the limit that applies to this startup", () => {
  const normal = decide({ ...ok, turnoverWithin: "no" }, TODAY);
  assert.match(normal.blockers[0], new RegExp(`₹${TURNOVER_CRORE} crore`));
  const deep = decide({ ...ok, turnoverWithin: "no", deepTech: "yes" }, TODAY);
  assert.match(deep.blockers[0], new RegExp(`₹${DEEP_TECH_TURNOVER_CRORE} crore`));
});

test("turnover is tested on every year, not the latest", () => {
  assert.match(decide({ ...ok, turnoverWithin: "no" }, TODAY).blockers[0], /every year, not the latest/);
});

test("splitting up an existing business is excluded however new the entity", () => {
  const v = decide({ ...ok, splitting: "yes", incorporatedOn: "2026-01-01" }, TODAY);
  assert.equal(v.tone, "no");
  assert.match(v.blockers[0], /splitting up or reconstructing/);
});

test("several failures are all reported, and the headline says so", () => {
  const v = decide({ ...ok, turnoverWithin: "no", innovative: "no", splitting: "yes" }, TODAY);
  assert.equal(v.blockers.length, 3);
  assert.match(v.headline, /more than one ground/);
});

test("a qualifying startup is told recognition is free, filed by itself, and is not funding", () => {
  const v = decide(ok, TODAY);
  assert.ok(v.notes.some((n) => /is not funding/.test(n)));
  assert.ok(v.notes.some((n) => /no government fee/i.test(n)));
  assert.ok(v.notes.some((n) => /own name/.test(n)));
});

test("a non-Deep-Tech startup is warned the ₹100 crore figure is out of date", () => {
  assert.ok(decide(ok, TODAY).notes.some((n) => /₹100 crore/.test(n)));
});

test("the age limit lands on the calendar day, including over a leap year", () => {
  assert.equal(ageLimitDate("2016-02-29", 10).toISOString().slice(0, 10), "2026-03-01");
  assert.equal(ageLimitDate("2020-01-01", 10).toISOString().slice(0, 10), "2030-01-01");
});

test("exactly on the limit date is too late", () => {
  // Ten years to the day: the window has closed.
  const v = decide({ ...ok, incorporatedOn: "2016-11-20" }, TODAY);
  assert.equal(v.tone, "no");
});
