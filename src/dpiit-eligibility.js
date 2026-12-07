// Can this business be recognised as a startup by DPIIT?
//
// Criteria from Gazette Notification G.S.R. 108(E) of 4 February 2026 (Ministry of Commerce and
// Industry, DPIIT). That notification changed things that much writing on the subject still has
// wrong: the turnover limit is ₹200 crore in each financial year, not ₹100 crore; cooperative
// societies are now eligible; and Deep Tech startups get 20 years and ₹300 crore instead of 10
// and ₹200.
//
// Not legal advice. See README.md for sources and limits.

/** @typedef {"pvtltd" | "llp" | "partnership" | "cooperative" | "proprietorship" | "notregistered"} Entity */

/**
 * @typedef {Object} Answers
 * @property {Entity | ""} entity
 * @property {string} incorporatedOn  Date of incorporation or registration, YYYY-MM-DD.
 * @property {"yes" | "no" | ""} deepTech  Deep Tech gets 20 years and ₹300 crore instead of 10 and ₹200.
 * @property {"yes" | "no" | ""} turnoverWithin  Has turnover stayed within the limit in EVERY financial year since incorporation?
 * @property {"yes" | "no" | ""} innovative  Working on something new or clearly better, or a scalable model that can create jobs or wealth.
 * @property {"yes" | "no" | ""} splitting  Formed by splitting up or reconstructing a business already in existence.
 */

/**
 * @typedef {Object} Verdict
 * @property {"yes" | "no" | "not-yet"} tone
 * @property {string} headline
 * @property {string} rule  The notification the verdict rests on.
 * @property {string[]} blockers
 * @property {string} [eligibleUntil]  The last date recognition can be applied for (YYYY-MM-DD), where age is what will end it.
 * @property {string[]} notes
 */

export const AGE_YEARS = 10;
export const DEEP_TECH_AGE_YEARS = 20;
export const TURNOVER_CRORE = 200;
export const DEEP_TECH_TURNOVER_CRORE = 300;
export const NOTIFICATION = "Gazette Notification G.S.R. 108(E), 4 February 2026";

const longDate = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

/** "1 April 2032" from "2032-04-01". @param {string} iso @returns {string} */
export function formatDate(iso) {
  const d = new Date(`${iso}T00:00:00Z`);
  return Number.isNaN(d.getTime()) ? "" : longDate.format(d);
}

/**
 * The day the age limit is reached, counted from incorporation.
 * @param {string} iso  YYYY-MM-DD
 * @param {number} years
 * @returns {Date | null}
 */
export function ageLimitDate(iso, years) {
  const start = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(start.getTime())) return null;
  const due = new Date(start);
  due.setUTCFullYear(due.getUTCFullYear() + years);
  return due;
}

const ENTITY_LABEL = {
  pvtltd: "a private limited company",
  llp: "an LLP",
  partnership: "a registered partnership firm",
  cooperative: "a cooperative society",
};

const HOW_TO_APPLY =
  "Recognition is free. The startup applies in its own name, from its own email and mobile number, on the National Single Window System; there is no government fee.";

/**
 * Decides whether a business can be recognised by DPIIT on the given answers.
 * Returns null until enough answers are given to decide.
 * @param {Answers} a
 * @param {Date} today  Passed in so results are reproducible.
 * @returns {Verdict | null}
 */
export function decide(a, today) {
  if (!a.entity) return null;

  if (a.entity === "notregistered") {
    return {
      tone: "not-yet",
      headline: "Not yet: there has to be a registered entity first",
      rule: NOTIFICATION,
      blockers: [
        "DPIIT recognises an entity, not an idea. A private limited company, an LLP, a registered partnership firm or a cooperative society can be recognised; nothing unregistered can.",
      ],
      notes: [
        "The clock starts at incorporation, so registering sooner is not always better — the ten years run from that date whether or not you trade.",
      ],
    };
  }

  if (a.entity === "proprietorship") {
    return {
      tone: "no",
      headline: "A sole proprietorship cannot be recognised",
      rule: NOTIFICATION,
      blockers: [
        "DPIIT recognises a private limited company, an LLP, a registered partnership firm or a cooperative society. A proprietorship is none of these, whatever its turnover or its product.",
      ],
      notes: [
        "This is about the form, not the business. Converting to a private limited company or an LLP, or registering a partnership, makes the same business eligible — and the age limit will then run from that new registration date.",
      ],
    };
  }

  if (!a.incorporatedOn || !a.deepTech || !a.turnoverWithin || !a.innovative || !a.splitting) return null;

  const deep = a.deepTech === "yes";
  const years = deep ? DEEP_TECH_AGE_YEARS : AGE_YEARS;
  const crore = deep ? DEEP_TECH_TURNOVER_CRORE : TURNOVER_CRORE;

  const blockers = [];
  const notes = [];
  /** @type {string | undefined} */
  let eligibleUntil;

  const limit = ageLimitDate(a.incorporatedOn, years);
  if (limit && limit <= today) {
    blockers.push(
      `More than ${years} years have passed since incorporation. Recognition closed on ${formatDate(limit.toISOString().slice(0, 10))}, and the limit cannot be extended.`,
    );
  } else if (limit) {
    eligibleUntil = limit.toISOString().slice(0, 10);
  }

  if (a.turnoverWithin === "no") {
    blockers.push(
      `Turnover has exceeded ₹${crore} crore in at least one financial year since incorporation. The test is every year, not the latest one, so a single year above the line closes it.`,
    );
  }

  if (a.innovative === "no") {
    blockers.push(
      "DPIIT asks for work towards a new or clearly improved product, process or service, or a scalable model with potential to create employment or wealth. A business that is none of these is not within the definition.",
    );
  }

  if (a.splitting === "yes") {
    blockers.push(
      "An entity formed by splitting up or reconstructing a business already in existence is excluded, however new the entity itself is.",
    );
  }

  notes.push(
    deep
      ? `Deep Tech gets ${DEEP_TECH_AGE_YEARS} years and ₹${DEEP_TECH_TURNOVER_CRORE} crore instead of ${AGE_YEARS} and ₹${TURNOVER_CRORE}, under the 4 February 2026 notification. DPIIT decides whether a startup is Deep Tech; saying so here does not make it so.`
      : `Since 4 February 2026 the turnover limit is ₹${TURNOVER_CRORE} crore in each financial year, not the ₹100 crore that much writing on this still says, and cooperative societies are eligible.`,
  );
  notes.push(
    "Recognition is not funding. It opens the door to the section 80-IAC tax holiday and to schemes and state policies that ask for it, but each of those runs its own selection, and being recognised wins none of them.",
  );

  if (blockers.length === 0) {
    notes.push(HOW_TO_APPLY);
    return {
      tone: "yes",
      headline: `Yes: ${ENTITY_LABEL[a.entity]} on these answers can be recognised`,
      rule: NOTIFICATION,
      blockers,
      eligibleUntil,
      notes,
    };
  }

  return {
    tone: "no",
    headline: blockers.length === 1 ? "Not on these answers" : "Not on these answers, on more than one ground",
    rule: NOTIFICATION,
    blockers,
    notes,
  };
}
