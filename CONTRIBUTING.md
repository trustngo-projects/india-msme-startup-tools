# Contributing

Thank you for helping. Corrections and translations are especially welcome.

## Legal corrections

Every rule in `src/` must point to a government notification, gazette or published scheme guideline. When you propose a change:

1. Cite the section, rule or notification and its date.
2. Add or change a test in `the matching file in `test/`` that fails before your change and passes after it.
3. Run `node --test`; all tests must pass.

If a rule changes, open an issue with a link to the official notification (Ministry of MSME, KVIC or DPIIT).

## Translations

The notes returned by the modules are in English. To add Hindi or another Indian language, open an issue first so that we can agree on how translations are structured. Legal wording must stay accurate, so a second reviewer who reads both languages checks each translation.

## Style

- No runtime dependencies.
- Plain JavaScript (ES modules) with JSDoc types, so the code runs without a build step.
- Keep the notes in plain language.

By contributing, you agree that your contribution is licensed under the MIT licence of this project.
