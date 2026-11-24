# Plan: ECA planner on headstartphuket.com with live sheet data

- Task: `feat/eca-planner` · opened 2026-11-24 · rewritten 2026-11-24 (v4 mockup + ECA master sheet)
- Live baseline (Gate 1): `Site-Scripts/live-site-backups-2026-11-23`
- Roadmap: `eca-planner`
- Project folder: [README.md](README.md) · integration detail: [docs/integration.md](docs/integration.md)

> Approval locks this file. Any edit after approval blocks code commits until the user approves again.

## In plain English
Parents get an official **ECA Planner** page on the school website. It follows the same page style as the core pages: the Primary/Foundation hero at the top, then the planner filling a Divi row. In four numbered steps they:
1. say who they're planning for (term, campus and year; several children if needed);
2. narrow the list by interests, free days and kind of activity;
3. add activities, with clashes blocked and offered as a swap;
4. get a printable booking checklist to use in Engage.

The activity list comes from the ECA team's own Google Sheet (the "ECA Proposal HOF" master), through a public **Website feed** tab that only holds parent-facing columns. Changes staff make appear on the site within about 10 minutes. Booking still happens in Engage. Nothing is stored about families: choices stay in the parent's own browser.

What could go wrong: a mistake in the sheet reaches parents quickly. That's why the feed only shows rows with an agreed Engage status, and the site keeps the last good copy if the sheet breaks.

## Problem / goal
- **Problem:** a parent built a useful ECA picker (github.com/damuraiz/headstart-dashboard; the parent approved use and changes). It reads a hand-refreshed snapshot, so it falls behind. It also hard-codes "Term 1", a 5,000 THB extra fee and 2 free ECAs, which are wrong today: Chaofah gives 3 free sessions and Terms 2 & 3 fees differ. It also lets parents plan clashing activities.
- **Goal:** an official, on-brand planner on headstartphuket.com, fed live from the ECA master sheet, that helps parents get through a long and complicated list. Eligibility comes from the sheet's year groups; fees, sessions and free allowances are correct per campus and term; descriptions come from the sheet.
- **Out of scope for this task:** booking or availability from Engage (a later roadmap item); multi-language (English only for now).

## Proposed changes

### 1. Google Sheet (done by the ECA team, guided by us; not code)
- **`Website feed` tab:** one `QUERY` per campus copying only public columns (code, programme, section, type, status, day, time, location, min–max, years, both terms' sessions/fee per session/admin/total, provider, category, description) and only rows passing the publish rule. Clean single header row. Spec in `docs/integration.md`.
- **`Website settings` tab:** free HeadStart ECAs per campus, extra-ECA fee per campus and term.
- **Descriptions:** in the existing hidden `WebsiteDesciptions` tab (Unique Code → 2–3 sentence blurb), pulled into the feed.
- **Publish to web as CSV:** only `Website feed` and `Website settings`. The master tabs stay private, because they contain staff, accounting and paid-hours data.
- **Data fixes before launch:** the 79 rows in `data/generated/needs-attention.csv`, mostly year-group ticks that disagree with titles, plus rows missing times.

### 2. App source: `work/eca-planner/app/` (tracked, never shipped as source)
- The v4 mockup becomes the product: `AppV4.tsx` + `v4.css`. The earlier versions and the parent's original `App.tsx` are kept for reference.
- **Data layer:**
  - replace the bundled snapshot with a fetch of `/wp-json/hs/v1/eca-sheets`;
  - port `scripts/hof_to_json.py` rules to `src/lib/feed.ts`: header check, Duty/internal/monitoring rows dropped, kind from Type, eligibility from years, both terms' fees, provider, description;
  - unit tests from today's real rows: a title/ticks mismatch, a no-time row, a Duty row, Chaofah 3 free vs Cherngtalay 2 free, a TBC extra fee.
- **Pricing from `Website settings`** (no hard-coded fees). Anything missing shows "TBC", never a guess.
- **Show the last-updated time,** and a "list may be out of date" notice when the endpoint returns `stale: true`.
- **Card design (agreed 24 Nov 2026): layout A, expanded,** as in the v4 mockup.
  - **Every card is the same size:** fixed slots for the title (2 lines), year line, blurb (3 lines), four info lines (time, place, sessions, provider / invitation / type) and a details box (group size, fee breakdown).
  - **Cut-off blurbs** show in full on hover, keyboard focus or tap.
  - **The clash note** is a red chip on the card's top edge, and the swap confirmation overlays the bottom, so neither changes the card height.
  - The sample blurbs in `AppV4.tsx` are mockup-only and are removed in the build.
- **Build:** Vite library build with fixed names. `npm run build:site` writes the two files below. All CSS is scoped under `#hs-eca-planner`.
- **Tidy-up before build:** remove the mockup-only code (`TERM` global becomes a prop/context, v1–v3 entry points excluded from the site build). Keep the custom child switcher, focus bar, swap flow and print-only checklist.

### 3. Built files (shipped, in `tools/hs` code paths so handover packages them)
- `Site-Scripts/js/apps/eca-planner.js` and `Site-Scripts/css/apps/eca-planner.css`.
- They sit in subfolders, so the local loader (top-level `*.js` / `*.css` only) doesn't load them on every page.
- Live location: `wp-content/uploads/hs-apps/eca-planner/`.

### 4. `Site-Scripts/php/eca-planner.code-snippets.php` (new Code Snippet)
- **REST route** `GET /wp-json/hs/v1/eca-sheets`, which:
  - fetches the two published CSVs with `wp_remote_get` and checks the header row;
  - returns `{ fetchedAt, stale, feed: "<csv>", settings: "<csv>" }`;
  - caches for 10 minutes (transient `hs_eca_sheets`) and keeps a last good copy (option `hs_eca_sheets_last_good`, not autoloaded);
  - sends `Cache-Control: public, max-age=300`;
  - takes no input: the CSV URLs are constants in the snippet.
- **Shortcode** `[hs_eca_planner]`:
  - outputs `<div id="hs-eca-planner">`, a loading message and a `<noscript>` link to the Parent Portal;
  - enqueues the JS (as `type="module"`) and CSS only on pages that use it, versioned by file modified time.
- **New DB keys:** the transient and option above. No rewrite rules, no post meta.

### 5. Page (built on live by the dev or us in Divi; not code)
`/en/eca-planner/` contains:
- the **Hero Section copied from the Primary page** (`work/eca-planner/app/divi/eca-planner-hero.divi.txt`), with ECA wording and a photo to be chosen;
- one full-width row with a Code module holding `[hs_eca_planner]`;
- a short Divi text line crediting the parent who built the original tool.

## Risks & rollback
- **Sheet mistakes go live in about 10 minutes.** Mitigated by:
  - the publish rule on Engage status;
  - rows without a day/time or year groups being left out;
  - unreadable fees showing "TBC";
  - the "needs attention" check, run before launch and after big sheet edits.
- **Someone restructures the feed tab.** The header check fails and the endpoint serves the last good copy with `stale: true`; the page shows "may be out of date". Fix: restore the columns.
- **Internal data exposure.** Only the feed and settings tabs are published, never the master. Check the published CSV columns before launch, as a UAT item.
- **Google stops serving the CSV, or the school unpublishes it.** Same fallback as above. Longer-term option: a service account (see `docs/integration.md`).
- **Caching:** REST responses aren't page-cached (WP Super Cache, Cloudflare APO). The page HTML is cached as normal, and data loads after the page.
- **Divi caches CSS per page;** purge Divi static CSS after building the page.
- **Style leaks:** all app CSS is scoped to `#hs-eca-planner`. The site's global rule forcing heading margins and bottom padding to 0 is worked around by spacing on wrappers, not headings.
- **Rollback:** deactivate the snippet and unpublish the page. The uploaded files are inert without the snippet. Nothing else depends on them.

## Testing strategy
### Automated (Gate 4)
- `tools/hs lint` (PHP snippet, JS bundle syntax).
- In `work/eca-planner/app`: `npm test` (the parent's suite plus the new feed/pricing tests), `npx tsc --noEmit`, `npm run build:site`.
- Endpoint checks on headstart.local (pointed at the real published CSVs):
  - `GET /wp-json/hs/v1/eca-sheets` → 200 JSON with both CSVs;
  - a second call within 10 minutes → same `fetchedAt`;
  - with a broken CSV URL locally → 200 with `stale: true` and the last good data;
  - `GET /en/eca-planner/` → 200 with the bundle loaded;
  - another page → bundle not loaded.

### UAT checklist for the user (Gate 5)
- [ ] The page matches core pages: same hero, the planner fills the row, and nothing breaks at desktop, tablet and phone sizes.
- [ ] Chaofah Year 3, Terms 2 & 3: activities match the feed; 3 HeadStart ECAs show "Included"; the 4th shows the extra fee (or TBC).
- [ ] Cherngtalay: 2 included; switching to Term 1 changes fees and session counts.
- [ ] Two children with different campuses and years: the focus bar, gold switcher and step 2 questions all follow the selected child; each child keeps their own filters.
- [ ] Adding a clashing activity offers "Swap in" and never leaves a clash. An old plan with a clash is flagged in the week panel and checklist.
- [ ] Interest, day and kind filters, the per-question Clear, Clear all and Hide clashes all work.
- [ ] The booking checklist prints only the checklist (school header, children, totals).
- [ ] Cards show the agreed extra information (blurb, sessions, provider, fee breakdown) in the agreed layout.
- [ ] Editing a description in the sheet shows on the page within about 10 minutes.
- [ ] The published CSVs contain no staff, accounting or hours columns.
- [ ] Reloading keeps the plan; "Clear saved choices" resets it.

## Deployment notes for the dev (Gate 7)
1. **ECA team, before go-live:**
   - the `Website feed` and `Website settings` tabs exist and are published as CSV;
   - the needs-attention rows are fixed;
   - the publish rule is agreed.
2. Upload `js/apps/eca-planner.js` and `css/apps/eca-planner.css` to `wp-content/uploads/hs-apps/eca-planner/` (new folder).
3. Add the Code Snippet "ECA Planner" from `php/eca-planner.code-snippets.php`, run everywhere, and activate it. Check the two CSV URLs at the top match the published tabs.
4. Create `/en/eca-planner/` in Divi:
   - the hero section from `eca-planner-hero.divi.txt`, with the chosen photo;
   - a full-width row with a Code module `[hs_eca_planner]`;
   - the credit line;
   - then publish.
5. Settings → Permalinks → Save (new REST route).
6. Purge Divi static CSS for the page, WP Super Cache and Cloudflare APO.
7. Smoke checks:
   - `/wp-json/hs/v1/eca-sheets` returns both CSVs;
   - the page loads the planner with today's data;
   - another page doesn't load the bundle.
8. Later: ask the parent to point `headstart.dnx.team` at the new page.

## Decisions needed before or during build
- Publish rule by Engage status. Suggested: show Ready for approval, Change made, New ECA and Active in Engage; hide Draft, Cancelled and Remove ECA.
- Whether teacher names are published.
- Extra-ECA fee per campus and term (the `Website settings` tab).
- Category and Provider columns in the feed; descriptions written in `WebsiteDesciptions`.
- Hero photo.
