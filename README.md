# PeriodPainCare.com

Astro static site. English first; `ja` and `zh-hant` are registered in `src/i18n/config.ts` but not enabled.

## Commands
- `npm run dev` — local dev, drafts visible
- `npm run build` — production build (drafts excluded) + compliance checks
- `npm run build:preview` — build including drafts

## Publishing an article
1. Add the reviewer to `src/content/people.json` (role `medicalReviewer`, with `credentials` and `licenseUrl`).
2. In the article set `status: published`, `reviewer`, `reviewedAt`, `publishedAt`.

The build fails if a published article has no reviewer.

## Before launch
- [ ] (optional) add a licensed clinician as `medicalReviewer` (credentials + license URL) and update the review policy page
- [ ] `PUBLIC_CONTACT_EMAIL` and, when ready, `PUBLIC_NEWSLETTER_ACTION`
- [ ] Legal review of the privacy and affiliate pages and `src/config/banned-words.mjs`
