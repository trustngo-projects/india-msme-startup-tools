# India MSME and startup tools

Three small, dependency-free JavaScript modules that answer common questions for small businesses and founders in India:

| Module | Question it answers | Rule it follows |
|---|---|---|
| `msme-classification` | Is my enterprise micro, small or medium (for Udyam registration)? | MSME notification S.O. 2119(E) of 26 June 2020, limits revised by S.O. 1364(E) from 1 April 2025 |
| `pmegp` | How much PMEGP margin-money subsidy would my project get, and what do I put in? | PMEGP guidelines (KVIC / Ministry of MSME), published for 2021-22 to 2025-26 |
| `dpiit-eligibility` | Can my business be recognised as a startup by DPIIT, and until when? | Gazette Notification G.S.R. 108(E) of 4 February 2026 |

Each one returns a plain result plus notes in plain English that flag what the figures cannot settle. They are the same rules behind the free tools on impactoryhub.com, released here so anyone can use, check, translate or build on them.

> **Not legal or financial advice.** Rules change: check the current notification, and for PMEGP confirm with KVIC or your District Industries Centre that the scheme is open, before acting.

## Use

No install or build step is needed. The modules run in any modern browser and in Node.js 18 or later. Inputs are strings, as a user would type them. Blank means "not given", which is not the same as zero.

### MSME classification

```js
import { classify } from "./src/msme-classification.js";

// ₹ crore. Exports are left out of turnover for classification.
const r = classify({ investment: "1", turnover: "60", exports: "55" });
r.category;      // "micro"
r.countedTurnover; // 5
r.exportsSaved;  // { from: "small", to: "micro" }
```

Rules applied:
- **Both tests apply.** Crossing either the investment or the turnover ceiling moves the enterprise up a category.
- **Exports are excluded** from turnover.
- **Limits are inclusive.** Micro is up to ₹2.5 crore investment and ₹10 crore turnover, small up to ₹25 crore and ₹100 crore, and medium up to ₹125 crore and ₹500 crore.

### PMEGP subsidy estimate

```js
import { estimate, formatRupees } from "./src/pmegp.js";

const e = estimate({
  activity: "manufacturing", // or "service"
  area: "rural",             // or "urban"
  category: "special",       // or "general"
  cost: "20",                // ₹ lakh
  classVIII: "yes",
  newUnit: "yes",
});
formatRupees(e.subsidy);         // "₹7,00,000"  (35% of ₹20 lakh)
formatRupees(e.ownContribution); // "₹1,00,000"  (5%)
formatRupees(e.bankLoan);        // "₹12,00,000"
```

Rules applied:
- **Subsidy:** 15% urban or 25% rural for general category; 25% or 35% for special category.
- **Own contribution:** 10% for general, 5% for special, on the whole project cost.
- **Caps:** subsidy is paid on up to ₹50 lakh for manufacturing and ₹20 lakh for service.
- **Education:** applicants must be Class VIII pass for projects above ₹10 lakh in manufacturing or ₹5 lakh in service.
- **New units only.**

### DPIIT startup recognition

```js
import { decide } from "./src/dpiit-eligibility.js";

const v = decide(
  { entity: "llp", incorporatedOn: "2022-04-01", deepTech: "no",
    turnoverWithin: "yes", innovative: "yes", splitting: "no" },
  new Date(), // pass the date so results are reproducible
);
v.tone;          // "yes"
v.eligibleUntil; // "2032-04-01"
```

Rules applied:
- **Eligible forms:** private limited company, LLP, registered partnership firm or cooperative society. A proprietorship is not eligible.
- **Age:** up to 10 years from incorporation, or 20 for Deep Tech.
- **Turnover:** up to ₹200 crore in every financial year (₹300 crore for Deep Tech).
- **Other tests:** the business must be innovative or scalable, and must not be formed by splitting up an existing business.

## Tests

```sh
node --test
```

The 41 tests cover every threshold boundary, the export exclusion, the PMEGP caps and education rule, the Deep Tech and leap-year date rules, and the wording of the notes.

## Sources

The texts below are published by the Government of India:

- **Ministry of MSME:** notifications S.O. 2119(E) (26 June 2020) and S.O. 1364(E) (in force from 1 April 2025), under section 7 of the MSMED Act, 2006.
- **KVIC and Ministry of MSME:** PMEGP scheme guidelines, also summarised on myScheme.
- **DPIIT, Ministry of Commerce and Industry:** Gazette Notification G.S.R. 108(E), 4 February 2026.

## Contributing

Corrections to the rules (with the notification they come from) and Hindi translations are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md).

## Privacy

The modules collect, store and send nothing. See [PRIVACY.md](PRIVACY.md).

## Licence

[MIT](LICENSE) © 2026 Trustngo Projects and Innovations, a Section 8 company in Delhi, India.
