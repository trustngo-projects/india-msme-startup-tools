// PMEGP: how much margin-money subsidy, and what the applicant has to put in.
//
// Prime Minister's Employment Generation Programme, run by the Ministry of MSME through KVIC,
// state Khadi boards and District Industries Centres. Rates, caps and conditions follow the
// scheme guidelines as published by KVIC and on myScheme for the period 2021-22 to 2025-26.
//
// ONE CAVEAT EVERY RESULT CARRIES. This works out what the subsidy WOULD be on these rates.
// Whether the scheme is taking applications, and on what terms after 2025-26, is a question for
// KVIC or the District Industries Centre. The notes say so rather than implying money is waiting.
//
// Not legal or financial advice. See README.md for sources and limits.

/** @typedef {"manufacturing" | "service"} Activity */
/** @typedef {"rural" | "urban"} Area */
/** @typedef {"general" | "special"} Category */

/** One lakh in rupees. */
export const LAKH = 100_000;

/**
 * Project cost that can carry subsidy. Above this a bank may still lend, but no subsidy is paid.
 * @type {Record<Activity, number>}
 */
export const CAP = {
  manufacturing: 50 * LAKH,
  service: 20 * LAKH,
};

/**
 * The project cost above which the applicant must be at least Class VIII pass.
 * @type {Record<Activity, number>}
 */
export const EDUCATION_THRESHOLD = {
  manufacturing: 10 * LAKH,
  service: 5 * LAKH,
};

/** @type {Record<Category, Record<Area, number>>} */
export const SUBSIDY_RATE = {
  general: { urban: 0.15, rural: 0.25 },
  special: { urban: 0.25, rural: 0.35 },
};

/** Applicant's own contribution, as a share of the whole project cost. @type {Record<Category, number>} */
export const OWN_CONTRIBUTION = { general: 0.1, special: 0.05 };

/** The guideline period these rates are published for. */
export const GUIDELINE_PERIOD = "2021-22 to 2025-26";

/**
 * @typedef {Object} Answers
 * @property {Activity | ""} activity
 * @property {Area | ""} area
 * @property {Category | ""} category
 * @property {string} cost  Project cost in ₹ lakh, as typed.
 * @property {"yes" | "no" | ""} classVIII  Class VIII pass or above.
 * @property {"yes" | "no" | ""} newUnit  A new unit, with no government subsidy taken before.
 */

/**
 * @typedef {Object} Estimate
 * @property {boolean} eligible
 * @property {string[]} blockers
 * @property {number} cost
 * @property {number} subsidisedCost  The part of the cost that can carry subsidy.
 * @property {number} rate
 * @property {number} subsidy
 * @property {number} ownContribution
 * @property {number} bankLoan
 * @property {number} aboveCap  Cost above the cap, which gets no subsidy.
 * @property {string[]} notes
 */

const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });

/** Indian digit grouping, e.g. "₹5,00,000". @param {number} amount @returns {string} */
export function formatRupees(amount) {
  if (!Number.isFinite(amount)) return "";
  return inr.format(Math.round(amount));
}

/** @param {string} value @returns {number | null} */
function lakh(value) {
  const text = String(value ?? "").trim();
  if (!text) return null;
  const n = Number(text);
  if (!Number.isFinite(n) || n <= 0) return null;
  return n * LAKH;
}

/**
 * Estimates the PMEGP subsidy, own contribution and bank loan.
 * Returns null until every answer is given.
 * @param {Answers} a
 * @returns {Estimate | null}
 */
export function estimate(a) {
  if (!a.activity || !a.area || !a.category || !a.classVIII || !a.newUnit) return null;
  const cost = lakh(a.cost);
  if (cost === null) return null;

  const cap = CAP[a.activity];
  const subsidisedCost = Math.min(cost, cap);
  const aboveCap = Math.max(0, cost - cap);
  const rate = SUBSIDY_RATE[a.category][a.area];
  const ownRate = OWN_CONTRIBUTION[a.category];

  const blockers = [];
  if (a.newUnit === "no") {
    blockers.push(
      "PMEGP funds new units only, and a unit that has already had a government subsidy is not eligible. An existing PMEGP, REGP or MUDRA unit that has repaid its first loan can apply for the separate upgrade loan instead.",
    );
  }
  if (a.classVIII === "no" && cost > EDUCATION_THRESHOLD[a.activity]) {
    blockers.push(
      `Projects above ₹${EDUCATION_THRESHOLD[a.activity] / LAKH} lakh in ${a.activity === "manufacturing" ? "manufacturing" : "business or service"} need the applicant to be at least Class VIII pass. A smaller project does not.`,
    );
  }

  const eligible = blockers.length === 0;
  const subsidy = eligible ? rate * subsidisedCost : 0;
  // The applicant's own contribution is reckoned on the whole project cost, not the capped part.
  const ownContribution = eligible ? ownRate * cost : 0;
  const bankLoan = eligible ? Math.max(0, cost - subsidy - ownContribution) : 0;

  const notes = [];
  notes.push(
    `These are the rates published for ${GUIDELINE_PERIOD}. Check with KVIC or your District Industries Centre that the scheme is open and on the same terms before you apply.`,
  );
  notes.push(
    a.category === "special"
      ? "Special category covers SC, ST, OBC, minorities, women, ex-servicemen, transgender and differently abled applicants, and the North East, hill and border areas and aspirational districts. It raises the subsidy and lowers what you put in."
      : "Special category applicants — SC, ST, OBC, minorities, women, ex-servicemen, transgender, differently abled, and those in the North East, hill and border areas or aspirational districts — get 25% urban or 35% rural, and put in 5% instead of 10%.",
  );
  if (aboveCap > 0) {
    notes.push(
      `Only the first ${formatRupees(cap)} carries subsidy. The bank may still lend against the rest, but no subsidy is paid on ${formatRupees(aboveCap)} of this project.`,
    );
  }
  notes.push(
    "One person per family, counting self and spouse. Meat processing, tobacco, intoxicants and liquor outlets are excluded, as are crop cultivation, plantations, sericulture, horticulture, floriculture and animal husbandry — though value addition on those is allowed.",
  );
  notes.push(
    "The bank decides the loan, and KVIC, the state Khadi board or the District Industries Centre forwards the application. Applying on the KVIC portal is free, and the subsidy is released to the bank, not to you.",
  );

  return { eligible, blockers, cost, subsidisedCost, rate, subsidy, ownContribution, bankLoan, aboveCap, notes };
}
