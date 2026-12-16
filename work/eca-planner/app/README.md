# HeadStart ECA Picker

Unofficial, privacy-first family planner for HeadStart ECA choices in Term 1, 2026–2027. It is a fully static Vite/React application: profiles and choices stay in versioned browser `localStorage`, and the application has no API, account system, analytics, or database.

## Local development

Requirements: Node.js 20 or newer.

```bash
npm ci
npm run dev
npm test
npm run build
```

Vite serves the application under `/eca-picker/`. The production output is written to `dist`.

## Catalogue snapshot

The published build reads the committed `src/data/activities.generated.json`; it never fetches Google Sheets in a visitor's browser. To refresh the snapshot:

```bash
npm run sync:data:check
npm run sync:data
npm test
```

The check command downloads and compares the Chaofah and Cherngtalay sheets without changing tracked files. The write command normalizes activities, applies audited `scripts/data-overrides.json`, calculates a stable content revision, preserves removed activities for saved-plan warnings, and writes a detailed diff and anomaly report to `src/data/sync-report.generated.json`. Review the report before committing a new snapshot. Spreadsheet error titles are never published; missing day/time makes an activity unavailable, while missing capacity or location is shown as TBC.

## Cloudflare Pages

Create a Pages project connected to `damuraiz/headstart-dashboard` with:

- Production branch: `main`
- Build command: `npm ci && npm run build`
- Build output directory: `dist`
- Node.js: 20 or newer

The committed `_redirects` sends `/` and `/eca-picker` to `/eca-picker/`. The committed `_headers` applies CSP, Referrer-Policy, clickjacking protection, MIME sniffing protection, and a restrictive Permissions-Policy to the application path.

In **Workers & Pages → project → Custom domains**, add `headstart.dnx.team`. Cloudflare will create the DNS record automatically when `dnx.team` is already a zone in the same account. Associating the domain in Pages is required; adding only a manual CNAME can produce a 522.

Cloudflare references: [custom domains](https://developers.cloudflare.com/pages/configuration/custom-domains/), [headers](https://developers.cloudflare.com/pages/configuration/headers/), [redirects](https://developers.cloudflare.com/pages/configuration/redirects/).

## Product boundaries

This planner estimates fees and helps compare schedules. It does not book an ECA, verify live availability, or replace the official Parent Portal. ECA titles are retained in English to match school data. The interface supports English, Russian, Chinese, French, Thai, Spanish, and German.
