# Plan: ECA planner on headstartphuket.com with live sheet data

- Task: `feat/eca-planner` · opened 2026-11-24 · rewritten 2026-11-24 (v4 mockup + ECA master sheet) · Round 2 (ECA team feedback) added 2026-12-11 · Round 3 (bar off, live Sheet feed) added 2026-12-14, at the end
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

---

## Round 2: ECA team feedback (added 11 Dec 2026)

Since this plan was approved, the planner shipped as a **standalone demo plugin** (`plugin/headstart-eca-planner/`, bundled data snapshot, no Sheets link). Nick installed it on live behind Cloudflare Access at `/eca-planner-demo/` and made one fix, which is now in our copy (render-once counts only inside the loop). The ECA lead reviewed the demo. This round makes their changes to the plugin. The Sheets feed above stays on hold.

**Wording rule:** every new piece of wording below is a **draft until Jeremy says yes**. The current text sits next to each draft.

### Problem / goal
Make the demo match the ECA team's feedback (9 points), fix the day-filter bug, and refresh the bundled data from the 11 Dec sheet (703 activities, up from 433).

### Changes, file by file

**A. `plugin/headstart-eca-planner/headstart-eca-planner.php`** (plugin version 0.1.0 → 0.2.0)
1. Name: Plugin Name "HeadStart ECA Planner (demo)" → "HeadStart ECA Catalog Browser (demo)". The slug, shortcode `[hs_eca_planner]`, file names and `hs_` function names stay the same, so Nick's install updates in place.
2. Bar under the title:
   - Current: "Preview: this planner uses a snapshot of the ECA list and may not match Engage exactly. Always check and book in Engage."
   - New (the ECA lead's own words): "This activity browser is designed to help you explore and organise your child's ECA options. Please remember that all ECA bookings must be made through your Engage Parent Portal."
3. Loading and no-JavaScript text:
   - Current: "Loading the ECA planner…" → draft "Loading the ECA Catalog Browser…"
   - Current: "The ECA planner needs JavaScript. You can still book ECAs in the Parent Portal:" → draft "The ECA Catalog Browser needs JavaScript. ECAs are booked in the Engage Parent Portal:"

**B. `app/src/AppPlugin.tsx`** (+ `app/src/v5.css` / `v4.css` for styling; rebuilt into `plugin/.../assets/`)
4. **School terms (feedback 3):** remove the "Term 1 / Terms 2 & 3" switch. The browser shows one term, set in one place in the code (`CURRENT_TERM = 't23'`). Fees, session counts and "Estimated total" all follow it. Saved plans that had Term 1 chosen are moved to Terms 2 & 3.
   - Draft reply to the ECA lead's question: "I meant the Term 1 / Terms 2 & 3 switch at the top of the planner. It swaps the sessions and fees shown. Since Term 1 is nearly over, we'll show Terms 2 & 3 only and remove the switch."
5. **Printable timetable (feedback 4):** the printout becomes one timetable per child: a header row plus 15 rows (Monday–Friday × 3 ECA times), with 5 columns: **Day · Timeslot · Activity · ECA Type · Price**. Empty slots stay as blank rows, so the week's gaps are visible.
   - The 3 ECA times, from the sheet: **early** (14:15–15:10 starts), **15:30** and **late** (16:10–16:30 starts). The row shows the activity's real time.
   - Saturday activities get extra rows under Friday, only if any are chosen.
   - ECA Type: "Included HeadStart ECA" / "Extra HeadStart ECA" / "Academy" / "Outside provider" / "School assigned ECA".
   - Price: as the week panel shows it ("Included", the fee, or "TBC"). The estimated total goes underneath.
6. **No booking wording (feedback 5):** "booking list" becomes "wish list". Each string, current → draft:
   - "Booking checklist" (button and heading) → "Wish list"
   - "Ready to book" (eyebrow) → "Your wish list"
   - "Open Engage in another tab and tick each activity off as you book it. Places are first come, first served." → "Use this list when you book in the Engage Parent Portal. Places are first come, first served."
   - "Ready? Open your checklist and book each activity in Engage." → "Happy with your choices? Open your wish list."
   - "This is a plan only. Book every activity in Engage." → "This is a wish list only. All ECA bookings are made in the Engage Parent Portal."
   - "Choose the term you're booking for, then your child's campus and year group." → "Choose your child's campus and year group." (the term switch goes, per 4)
   - "Booking for" (term label) → removed with the switch
   - How it works step 4: "Book each one in Engage using your checklist" → "Book in the Engage Parent Portal using your wish list"
   - "List updated {date}. Nothing here is booked until you book it in Engage." → "List updated {date}. Nothing here is booked: all bookings are made in the Engage Parent Portal."
   - "Clashes with X: pick one before booking" → "Clashes with X: pick one"
   - "Add to plan" → "Add to wish list" · "Week plan" (panel eyebrow) → "Wish list"
   - Print: title and header "ECA booking checklist" → "ECA wish list"; footer "This is a plan only. Places are confirmed only when booked in Engage (Parent Portal)." → "This is a wish list only. All ECA bookings must be made through your Engage Parent Portal."
7. **School assigned ECA (feedback 6, 9-tooltip):**
   - Short label. Current: "**My child has a school-assigned place** (Booster, VAPP, AEN or EAL). Only tick this if the school has told you." → draft: "**School assigned ECA**", with the ⓘ tooltip beside it. The multi-child table column "Assigned place" → "School assigned ECA".
   - Tooltip. Current: "Some pupils are offered a place on a school-assigned programme: Boosters (extra academic support), VAPP (Very Able Pupil Programmes), AEN (additional educational support) or EAL (English as an Additional Language). The school contacts families directly about these places. Only tick this if your child has been offered one."
   - Draft: "Some ECAs are only open to pupils the school invites: Boosters (extra academic support), VAPP (Very Able Pupil Programmes), AEN (additional educational needs support) and EAL (English as an Additional Language). The school contacts families directly about these. Tick this only if your child has been offered a place, and those ECAs will appear in the list."
8. **Day filter bug (feedback 7):** reproduce it in the browser first. Likely cause: the day buttons count and enable days from the whole list, ignoring the chosen category. After picking "Sports", a day can say "12 activities" but show none, or the list jumps. The fix makes day counts follow the other filters (category, kind, search), and keeps a day that's switched on clickable so it can always be turned off. The exact fix is confirmed once the bug is reproduced.
9. **Category count (feedback 8):** remove the "7 activities" line under each category tile.
10. **Details on desktop (feedback 9):** desktop cards become compact like the phone cards: title, day and time, type and price, with Add and a "Details" button. Pressing it opens the blurb, sessions, location, provider and fee breakdown. One card open at a time.

**C. Data:** `npm run data:hof && npm run data:public` from the 11 Dec sheet (done; not tracked), then `npm run build:plugin`. The rebuilt `assets/eca-planner.js|css` are tracked.

**D. `plugin/headstart-eca-planner/readme.txt`, `README.md`:** new name, version 0.2.0, changelog.

### Out of scope this round
The Sheets feed, a fixed extra-ECA fee table, the ECA team's sheet fixes ([list](https://docs.google.com/document/d/1dmJsdn_obdVGCrp9pjTnSYKqfnE1RJLNQGmeLWDDpQA/edit)), and renaming the plugin slug.

### Risks & rollback
- **Saved plans in parents' browsers** (only staff can reach the demo): the term moves to Terms 2 & 3; chosen activities whose key is gone from the new data are dropped quietly, as now.
- **Duplicate Unique Codes in the sheet** (41 activities share a key with another) can make two cards act as one when added. The planner already keys by campus + code. If the new data shows this in testing, I'll list it for the ECA team instead of working around it.
- **Rollback:** Nick re-uploads the 0.1.0 zip (kept in `dist/` and in the handover's `rollback/`). Nothing is stored on the server.

### Automated tests (Gate 4)
- `php -l` on the plugin PHP (Local's PHP 8.2).
- `npm test` (existing suite) and `tsc -b`, both green.
- New unit tests: the timetable builder puts activities in the right day × time slot (early / 15:30 / late) and shows Saturday only when used; day counts follow the category filter.
- `http://headstart.local/eca-planner-plugin/` returns 200 and loads `eca-planner.js` 0.2.0. The page isn't empty when Yoast and Divi are active (Nick's fix).

### UAT checklist (Gate 5)
- [ ] Title bar shows the ECA team's new text; the name reads "ECA Catalog Browser" wherever it appears.
- [ ] No term switch; fees and session counts are for Terms 2 & 3.
- [ ] No "book"/"booking"/"checklist" wording apart from "bookings must be made through your Engage Parent Portal"; the list is called "Wish list".
- [ ] "School assigned ECA" label with the tooltip; ticking it shows Booster/VAPP/AEN/EAL activities.
- [ ] Pick a category (e.g. Sports), then use the day filter: the list and day counts behave correctly; days can be switched on and off.
- [ ] No counts under the category tiles.
- [ ] Desktop cards are compact; "Details" opens and closes the extra information.
- [ ] Print: one timetable per child, header + 15 rows, columns Day · Timeslot · Activity · ECA Type · Price, total underneath; fits A4.
- [ ] Phone layout still works (step by step, wish list sheet, print).

### Deploy notes (Nick)
- Replace the plugin with `headstart-eca-planner-0.2.0.zip` (Plugins → Add New → Upload → Replace current), on the Cloudflare Access demo page. No settings, no database, no permalinks.
- In Divi, change the demo page's hero title to "ECA Catalog Browser" (Jeremy does Divi edits).
- Purge WP Super Cache and Cloudflare APO for `/eca-planner-demo/` only.
- Smoke check: page loads the browser, new bar text, print preview shows the timetable.

---

## Round 3: bar off by default, live Google Sheet feed (added 14 Dec 2026)

Round 2 (plugin 0.2.0, all 9 ECA team points) is built and waiting to go to Nick. Jeremy checked the width on `headstart.local` (14 Dec): the browser already fills the Divi row. The live demo page looks narrower because of how that page was built in Divi, not the plugin. Jeremy fixes that page in Divi; no code change.

### Problem / goal
1. Jeremy writes the page's headings and blurbs in Divi, so the plugin's own bar under the title should go.
2. The browser still shows a snapshot bundled into the plugin (11 Dec). It should follow the ECA team's Google Sheet, so their changes reach parents within about 10 minutes without a new plugin release.
3. The sheet has data problems that will show up on the site once it's live. They need listing for the ECA team.

### Changes, file by file

**A. `plugin/headstart-eca-planner/headstart-eca-planner.php`** (0.2.0 → 0.3.0)
1. **Bar off by default.** `[hs_eca_planner]` outputs only the browser. `[hs_eca_planner notice="1"]` still shows the ECA lead's text, in case a page wants it.
2. **Settings page:** Settings → ECA Catalog Browser, admins only (`manage_options`), with two fields: the published CSV link for `Website feed` and for `Website settings`. Only `https://docs.google.com/spreadsheets/…` links are accepted. Saved as two options (not autoloaded). The page also shows the last fetch time, row count and any header problem, so Jeremy can see the link working without opening the code.
3. **REST route `GET /wp-json/hs/v1/eca-sheets`** (public, read-only, takes no input):
   - fetches both CSVs with `wp_remote_get` (10 s timeout) and checks the header row against the agreed columns;
   - caches for 10 minutes (transient `hs_eca_sheets`), and keeps a last good copy (option `hs_eca_sheets_last_good`, not autoloaded);
   - if a fetch fails or the header is wrong, it serves the last good copy with `stale: true`;
   - returns `{ fetchedAt, stale, feed, settings }`, with `Cache-Control: public, max-age=300`;
   - if no links are set, it returns `404 not_configured` and the browser uses the bundled snapshot, so the plugin still works as the demo does today.
4. `uninstall.php` also removes the new options and transient.

**B. App: `app/src/lib/feed.ts` (new) + `AppPlugin.tsx`**
5. **Feed converter in TypeScript,** porting the rules from `scripts/hof_to_json.py` + `public_snapshot.py`:
   - publish rule (decided 11 Dec): hide Draft, Cancelled and Remove ECA;
   - drop rows with no day/time or no year groups;
   - eligibility from the `Years` column; kind from `Type`; both terms' fees; provider; description;
   - Category: the sheet's `Category` column when filled, otherwise today's guess from the title;
   - fees and free allowances from `Website settings`; a blank shows "TBC", never a guess.
6. **Loading:** the browser asks the endpoint first and falls back to the bundled snapshot if it isn't configured or can't be reached. The "List updated {date}" line uses `fetchedAt`. When `stale` is true it adds: "This list may be out of date."
7. **Saved wish lists** stay keyed by campus + Unique Code, so they survive the switch from snapshot to live data.

**C. The Google Sheet** (not code; set up in the ECA master)
8. A `Website feed` tab and a `Website settings` tab, laid out as in `docs/integration.md`, published to the web as CSV (only those two tabs). Who sets it up is decided with Jeremy (below). I write the exact steps and formulas into `docs/sheet-setup.md`.

**D. Sheet review: `docs/sheet-issues.md` (new), for the ECA team**
From the 11 Dec copy (685 parent-facing rows):

| Problem | Rows | Effect on the site |
|---|---|---|
| Year-group ticks disagree with the title (e.g. "Years 2 to 4" ticked for Year 1) | 58 | Wrong children see the activity (or don't). Once the feed is live, the ticks decide. |
| No year groups ticked | 45 | Hidden from everyone |
| No day or time | 6 | Hidden |
| Two activities share a Unique Code on one campus | 37 codes | Adding one can add or replace the other in a wish list |
| No Category column | all | Categories are guessed from titles |
| No descriptions (`WebsiteDesciptions` is empty) | all | Cards have no blurb |
| Provider filled for only 86 rows | 599 blank | Outside providers not named on cards |
| Extra-ECA fee missing: Chaofah Term 1, Cherngtalay Terms 2 & 3 | 2 settings | Fee shows "TBC" |

The doc lists every row (campus, sheet row, Unique Code, programme, problem). It's regenerated by `npm run data:hof` from a fresh download, and the settings page shows the same header check once the feed is live.

**E. `readme.txt`, `README.md`:** version 0.3.0, changelog, how to set the links.

### Out of scope this round
Fixing the sheet's data (the ECA team does that), changing the live demo page in Divi (Jeremy), booking or availability from Engage, renaming the plugin slug.

### Risks & rollback
- **A sheet mistake reaches parents within about 10 minutes.** Mitigated by the publish rule, dropping rows with no time or years, "TBC" for unreadable fees, and the issues list before launch.
- **Someone renames or moves a feed column:** the header check fails and the last good copy is served with "may be out of date". The settings page shows the problem.
- **Internal data exposure:** only the two website tabs are published, never the master. Check the published CSVs' columns before launch (UAT).
- **The sheet is unpublished or Google is down:** last good copy, then the bundled snapshot.
- **Caching:** the REST response isn't page-cached by WP Super Cache or Cloudflare APO (`/wp-json/`). The page HTML is cached as normal, and the data loads after the page.
- **Rollback:** reinstall 0.2.0 (zip kept in `dist/`). The new options are harmless if left behind.

### Automated tests (Gate 4)
- `php -l` on the plugin PHP (Local's PHP 8.2); `npm test`; `tsc -b`.
- New unit tests for `feed.ts`, from real 11 Dec rows: publish rule, a no-time row, a no-years row, title/ticks mismatch (ticks win), Chaofah 3 free vs Cherngtalay 2, a blank extra fee → TBC, a bad header → rejected, a duplicate Unique Code.
- Endpoint checks on `headstart.local`, using local copies of the CSVs served from `headstart.local` until the real tabs are published:
  - no links set → 404 `not_configured`, and the page still loads from the snapshot;
  - links set → 200 with both CSVs; a second call within 10 minutes returns the same `fetchedAt`;
  - broken link → 200 with `stale: true` and the last good data;
  - a non-Google link is refused on save;
  - `/eca-planner-plugin/` → 200, loads `eca-planner.js` 0.3.0, no bar under the hero.

### UAT checklist (Gate 5)
- [ ] No bar under the hero on the local page; `notice="1"` brings it back.
- [ ] Settings → ECA Catalog Browser: paste the two links, save, and see the fetch time and row count.
- [ ] With the links set, the list matches the published `Website feed` tab (pick 3 activities and compare).
- [ ] Edit one activity's time in the feed tab: the site shows it within about 10 minutes.
- [ ] With a link broken on purpose, the page still works and says the list may be out of date.
- [ ] The published CSVs contain no staff, accounting or hours columns.
- [ ] A wish list made on 0.2.0 is still there after updating.
- [ ] `docs/sheet-issues.md` is clear enough to send to the ECA team.

### Deploy notes (Nick)
- Replace the plugin with `headstart-eca-planner-0.3.0.zip`. Then Settings → ECA Catalog Browser → paste the two published CSV links (Jeremy sends them).
- Settings → Permalinks → Save (new REST route).
- Purge WP Super Cache and Cloudflare APO for the demo page.
- Smoke check: `/wp-json/hs/v1/eca-sheets` returns both CSVs; the page loads with today's data and no bar.

### Decisions needed
- **The master sheet's link,** and who builds the two website tabs: Jeremy with my steps, the ECA team with a guide, or me with edit access.
- **Category and descriptions:** whether the ECA team will fill the new Category column and the blurbs before launch. Until then the site guesses categories and shows no blurbs.
- **Extra-ECA fees** for Chaofah Term 1 and Cherngtalay Terms 2 & 3.
