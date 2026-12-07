// Micro, small, medium — or none of them?
//
// Classification of enterprises under the MSMED Act, 2006, as notified by the Ministry of MSME:
// S.O. 2119(E) of 26 June 2020, with the limits revised by S.O. 1364(E) from 1 April 2025.
//
// Two rules decide most wrong answers:
//
//   1. BOTH tests apply. Investment and turnover each have a ceiling, and crossing EITHER moves
//      the enterprise up a category. It is not the better of the two, and not an average.
//   2. EXPORTS ARE LEFT OUT of turnover. An exporter counting its export sales can put itself a
//      whole category too high, and lose the delayed-payment protection and the ZED subsidy that
//      go with being micro or small.
//
// Not legal advice. See README.md for sources and limits.

/** @typedef {"micro" | "small" | "medium" | "above"} Category */

/**
 * The three bands, in ₹ crore. Limits are inclusive: exactly on the line stays in the band.
 * @type {{ key: Exclude<Category, "above">, label: string, investment: number, turnover: number }[]}
 */
export const BANDS = [
  { key: "micro", label: "Micro", investment: 2.5, turnover: 10 },
  { key: "small", label: "Small", investment: 25, turnover: 100 },
  { key: "medium", label: "Medium", investment: 125, turnover: 500 },
];

/**
 * @typedef {Object} Answers
 * @property {string} investment  ₹ crore in plant and machinery or equipment.
 * @property {string} turnover  ₹ crore total turnover, including exports.
 * @property {string} exports  ₹ crore of that turnover which is exports, and so left out.
 */

/**
 * @typedef {Object} Classification
 * @property {Category} category
 * @property {string} label
 * @property {number} countedTurnover  Turnover after exports are taken out: the figure the test runs on.
 * @property {number} investment
 * @property {("investment" | "turnover")[]} driver  Which test(s) put it in this category.
 * @property {{ from: Category, to: Category } | null} exportsSaved  How the export exclusion moved it, if at all.
 * @property {string[]} notes
 */

/** @type {Record<Category, string>} */
export const CATEGORY_LABEL = {
  micro: "Micro",
  small: "Small",
  medium: "Medium",
  above: "Above the MSME limits",
};

/** @param {string} value @returns {number | null} */
function num(value) {
  const text = String(value ?? "").trim();
  if (!text) return null;
  const n = Number(text);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

/**
 * The band an enterprise falls into: the HIGHER of the two tests, since crossing either moves it up.
 * @param {number} investment  ₹ crore
 * @param {number} turnover  ₹ crore, exports already removed
 * @returns {Category}
 */
export function bandFor(investment, turnover) {
  for (const b of BANDS) {
    if (investment <= b.investment && turnover <= b.turnover) return b.key;
  }
  return "above";
}

/**
 * Classifies an enterprise. Returns null until both investment and turnover are given.
 * @param {Answers} a
 * @returns {Classification | null}
 */
export function classify(a) {
  const investment = num(a.investment);
  const total = num(a.turnover);
  if (investment === null || total === null) return null;

  // Exports are left out of turnover for classification. An export figure larger than total
  // turnover is a typo rather than an answer, so it is capped instead of going negative.
  const exported = num(a.exports) ?? 0;
  const countedTurnover = Math.max(0, total - Math.min(exported, total));

  const category = bandFor(investment, countedTurnover);
  const band = BANDS.find((b) => b.key === category);

  /** @type {("investment" | "turnover")[]} */
  const driver = [];
  if (band) {
    // Which test stopped it dropping into the band below?
    const below = BANDS[BANDS.indexOf(band) - 1];
    if (below) {
      if (investment > below.investment) driver.push("investment");
      if (countedTurnover > below.turnover) driver.push("turnover");
    }
  } else {
    const top = BANDS[BANDS.length - 1];
    if (investment > top.investment) driver.push("investment");
    if (countedTurnover > top.turnover) driver.push("turnover");
  }

  const withoutExclusion = bandFor(investment, total);
  const exportsSaved =
    exported > 0 && withoutExclusion !== category ? { from: withoutExclusion, to: category } : null;

  const notes = [];
  notes.push(
    "Both tests apply. Investment and turnover each have a ceiling, and crossing either one moves the enterprise up a category — it is not the better of the two.",
  );
  if (exported > 0) {
    notes.push(
      `Exports are left out of turnover, so the test ran on ₹${countedTurnover} crore rather than ₹${total} crore.`,
    );
  } else {
    notes.push(
      "Exports, if you have any, are left out of turnover for this test. An exporter that counts them can put itself a whole category too high.",
    );
  }
  notes.push(
    "All GSTINs under one PAN count as a single enterprise, so figures are taken together across units rather than branch by branch.",
  );
  if (category === "micro" || category === "small") {
    notes.push(
      "Micro and small enterprises can file a delayed-payment case under the MSMED Act, which medium ones cannot. The ZED subsidy is also larger lower down: 80% for micro, 60% for small, 50% for medium.",
    );
  }

  return {
    category,
    label: CATEGORY_LABEL[category],
    countedTurnover,
    investment,
    driver,
    exportsSaved,
    notes,
  };
}
