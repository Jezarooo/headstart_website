# Plan: ECA planner on headstartphuket.com with live sheet data

- Task: `feat/eca-planner` · opened 2026-11-24 · rewritten 2026-11-24 (v4 mockup + ECA master sheet) · Round 2 (ECA team feedback) added 2026-12-11 · Round 3 (Apps Script feed, academy tick box, data fixes) rewritten 2026-12-15, at the end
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

**Wording rule:** every new piece of wording below is a **draft until Jeremy says yes**. The current text sits next to each draft. **Approved 16 Dec 2026** (Jeremy: "Wording approved"): the School assigned ECA tooltip, the Academy tooltip, the wish-list strings and the terms reply.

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

## Round 3: live sheet connection (Apps Script), academy tick box, data fixes (rewritten 15 Dec 2026)

Round 2 (plugin 0.2.0, all 9 ECA team points) is built and not yet sent to Nick. Its wording (tooltip, terms reply, wish-list strings) was approved by Jeremy on 16 Dec. Width: checked on `headstart.local` on 14 Dec; the browser fills the Divi row. The live demo page needs its Divi row set the same way (Jeremy, in Divi; no code).

This round replaces the 14 Dec version, which used a published CSV. Jeremy now has editor access to the master and asked for an **Apps Script** connection, tested on a **copy**.

### Ground rules for this round
- **Never edit the master** ("🌿 ECA Proposal HOF", school Shared Drive). All sheet work happens on the test copy: "ECA Proposal HOF (website test copy, 15 Dec) - DELETE AFTER TESTING" in Jeremy's personal Drive, made 15 Dec 04:19 and checked against the original (46 tabs, same rows and values).
- **The copy holds school data in a personal account.** It is deleted after testing. The launch connection runs under a school account (decision below).
- Rows are matched by **Unique Code**, never by row number. Row numbers shift as staff edit the sheet.

### Problem / goal
1. The browser shows a snapshot bundled into the plugin. It should follow the ECA team's sheet, with their changes reaching parents within about 10 minutes, and no internal data (staff, accounting codes, paid hours) ever leaving Google.
2. New feedback (Jeremy, 15 Dec): an **"Is your child enrolled in a HeadStart Academy?"** tick box under School assigned ECA.
3. Jeremy writes headings and blurbs in Divi, so the plugin's own bar under the title goes.
4. The ECA team's notes on the check sheet (14–15 Dec) change how the data is read: an activity open to Primary and Secondary is listed twice, once per section, with that section's years ticked; private lessons use a different format; the Engage Status column reflects Engage only.

### A. Sheet connection: Apps Script (new folder `work/eca-planner/apps-script/`)
**What it is:** a small program that lives inside the Google Sheet and runs on Google's servers. Deployed as a "web app", it gets its own web address that returns data. It runs as the person who deployed it, so it can read the private sheet, and it sends out only the columns we choose.

1. `Code.gs` (tracked in the repo; the repo copy is the source of truth) with `doGet()` that:
   - reads `ChaofahCity ECAs (ALL)` and `Cherngtalay ECAs (ALL)`, finds the header row by its "Unique Code" cell, and checks the expected column names (stops with an error message if a column moved);
   - returns, per campus, only these columns: Unique Code, Programme, Engage Status, Day of the Week, Time, Location, Min-Max, Type, both terms' weeks / fee per session / admin fee / total, and the Pre School…Year 13 ticks;
   - adds each row's section (from the section heading rows above it) and the campus banner text (free HeadStart ECAs);
   - adds descriptions from `WebsiteDesciptions` by Unique Code;
   - never returns staff names, teachers, accounting codes, hours or paid hours;
   - returns `{ generatedAt, campuses: {…} }` as JSON.
2. `appsscript.json` (manifest: time zone Asia/Bangkok, read-only Sheets scope).
3. `README.md`: how to paste, deploy and redeploy, written for Jeremy.
4. **Deploy (Claude, on the test copy, 15 Dec decision):** Claude sets it up in Jeremy's own Chrome (Claude in Chrome, signed in as his personal Google account): Extensions → Apps Script → paste the repo files → Deploy → New deployment → Web app → Execute as: Me → Who has access: Anyone. Google's "allow this script to see your spreadsheets" screen is Jeremy's to click. Claude records the web app address in `apps-script/README.md`.
5. **Test (me):** fetch the address from the Mac, check the JSON against the copy (row counts per campus, 10 sample activities compared cell by cell, no internal columns present), and time it.

### B. Plugin `plugin/headstart-eca-planner/` (0.2.0 → 0.3.0)
6. **Bar off by default.** `[hs_eca_planner]` outputs only the browser; `[hs_eca_planner notice="1"]` brings the ECA lead's text back.
7. **Settings → ECA Catalog Browser** (admins only): one field for the Apps Script web app address. Only `https://script.google.com/macros/s/…` addresses are accepted. The page shows the last fetch time, activity count per campus and any error.
8. **REST route `GET /wp-json/hs/v1/eca-sheets`** (public, read-only, no input):
   - fetches the Apps Script address on the server (`wp_remote_get`, 20 s timeout, follows Google's redirect);
   - checks the reply is the expected JSON shape;
   - keeps a last good copy (option `hs_eca_sheets_last_good`, not autoloaded) and always serves it at once; when it is over 10 minutes old (transient `hs_eca_sheets` gone), WP-Cron fetches a fresh copy in the background. **Changed during the build (15 Dec):** Google takes about 15 seconds to answer, too long to make a visitor wait;
   - `stale: true` only when the last check failed and the copy is over a day old;
   - returns `{ fetchedAt, stale, data }` with `Cache-Control: public, max-age=300`;
   - with no address set, returns `404 not_configured`, and the browser uses the bundled snapshot as now.
9. `uninstall.php` removes the new options and transient. `readme.txt` / `README.md`: 0.3.0 changelog and setup.

### C. Browser: `app/src/lib/feed.ts` (new), `AppPlugin.tsx`, tests
10. **Converter in TypeScript** from the Apps Script JSON, replacing the Python scripts for live data:
    - **merge rows that share a Unique Code on a campus** into one activity; its years are all the ticks from both rows; if other details differ (fee, group size, type), use the first row and flag the pair in the data check;
    - years come from the ticks (TRUE/FALSE or 1/0); the title is only used to check them;
    - times accept `:`, `.` and `;` (Swim Gold rows were dropped by the old parser because of `16;30`);
    - leave out Duty, internal and monitoring rows (as now), **private lessons** (different format, per the ECA team), and rows with no day/time or no years;
    - publish rule (kept, 15 Dec): rows marked Cancelled or Remove ECA are left out; every other status shows. The status text itself is never shown to parents;
    - fees: `#N/A` or blank shows "TBC", never a guess;
    - category: guessed from the title (as now) until the sheet has a Category column.
11. **Academy tick box (decided 15 Dec: works like the School assigned ECA box):** "Is your child enrolled in a HeadStart Academy?" under School assigned ECA, per child, with an ⓘ tooltip. Academy sessions (Type "Academies", about 83 rows per campus) are hidden unless it's ticked, exactly as VAPP/assigned sessions are today. Wording approved by Jeremy on 16 Dec. Saved wish lists keep working; the tick is stored per child.
11a. **Academy package rows.** Most academies have a "package" row covering several days (e.g. "Tue / Fri", package fee, `#N/A` weeks) next to one row per day with its own fee. Showing both would list each academy twice. Until the ECA team says which rows parents pick and pay for (asked in the check sheet), the browser shows the day rows and leaves out a package row when day rows with the same title and time exist; the test for it uses Basketball U11 (Chaofah rows 302 to 304).
12. **Loading:** the browser asks the endpoint first, falls back to the bundled snapshot, shows "List updated {date}" from `fetchedAt`, and adds "This list may be out of date." when `stale` is true.
13. The bundled snapshot is refreshed from the copy at build time, so the fallback is recent.

### D. Data check for the ECA team
14. `npm run sheet:check` (new script) reads the Apps Script JSON and writes the check list, matched by Unique Code:
    - year ticks vs title, **both ways** (missing years as well as extra ones), after merging Primary/Secondary rows;
    - no day/time, no years, `#N/A` fees, merged pairs whose details differ, codes that aren't 8 characters, stray header rows;
    - academy package rows next to day rows, and the same activity under two codes (e.g. HeadStart Choir, Cherngtalay rows 37 and 146);
    - blank Type, a code with no activity.
    The first pass was done by hand on 15 Dec from the live master (read only): 11 open rows rechecked (column J), 54 new rows added (rows 119 to 172, "New, found 15 Dec").
15. The results replace the Issues tab in the existing check sheet ("ECA sheet: website data check"), keeping the ECA team's notes and Fixed ticks for codes still listed. The repo keeps a CSV copy as our record.

### E. Test on V2 (`headstart-v2.local`)
16. When 0.3.0 passes UAT here, I write `work/eca-planner/v2-handover.md`: the plugin zip path, where to paste the script address, the shortcode, and what to check. This repo never does V2 work, so a V2 chat (in `~/Desktop/Websites/HeadStart-V2`, following its own rules and hub gate) installs the plugin on V2 and tests it with the same test-copy script. I'll offer that V2 chat as a new session with the handover as its brief.

### F. Added 16 Dec 2026 (Jeremy's UAT notes)
1. **Day heading bar under the clash badges (bug).** When the list scrolls, the navy day bar sticks to the top but the red "Clashes with …" badges show on top of it. Cause: both sit on the same layer (`z-index: 2` in `app/src/v5.css`), so the badges, which come later in the page, win. Fix in `v5.css`:
   - `.v3-day-heading` goes to `z-index: 5`, still below the step bar and top bars (6) so it slides under them;
   - each card `.v2-card` gets `isolation: isolate`, so its badges and tooltips stack inside the card and can never rise above the day bar.
2. **Intro section above the browser, 50/50: words left, photo right.** Built into the plugin, so it looks the same on the live site and V2 and ships with the plugin; no Divi work.
   - `headstart-eca-planner.php`: the shortcode prints the section above the browser. New shortcode options: `intro="0"` hides it; `intro_image="<media ID or URL>"` sets the photo (a media ID gives WordPress's responsive sizes). With no photo the words take the full width. On a phone the photo stacks under the words.
   - Styles in the plugin's own stylesheet, scoped to the section, in the browser's colours (navy, gold) and fonts.
   - Photo for testing: `uploads/2026/08/swim-pic.jpg` (squad with coach at the pool, already on the site). Jeremy can swap it on the page at any time.
   - **Draft wording (needs Jeremy's yes):**
     - Small heading: "A planning tool, not a booking system"
     - Heading: "Plan your child's ECAs"
     - Text: "Use this ECA Catalog Browser to see the activities your child can join, try out different combinations across the week, spot clashes and estimate the cost for the term."
     - Highlighted note, led by a large **IMPORTANT** chip (gold on navy, with a warning icon, like the browser's other chips but bigger): "**Nothing here is booked or reserved.** All ECA bookings must be made through the Engage Parent Portal, where places are first come, first served." (Added 16 Dec at Jeremy's request.)
   - The browser's own "Nothing here is booked" line under the steps stays, as a reminder further down.

### G. Added 16 Dec 2026 (Jeremy's second UAT pass)
1. **Intro photo:** a child enjoying crafts or robotics, from the ECA galleries in past Weekly updates, shown at **16:9**. Chosen: two pupils holding up their finished craft pieces, Chaofah ECA half-term mini camp (`HeadStart-Phuket_Chaofah-Campus_ECAs_Half-Term-Mini-Camp_0003.webp`, media 990185 on the local copy; the ID on live is looked up at deploy). The Robotics and Coding gallery shots only show the backs of heads at screens, and the camp promos are posters with text.
2. **Intro heading matches the site:** drop the small gold label ("A planning tool, not a booking system"); the heading uses the site's standard bordered heading (navy Montserrat 700, about 1.7rem, 6px gold bar on the left, padding 10px 0 10px 15px, as `.hs-heading-bordered` in `core.css`). The words line up with the top of the photo instead of being centred.
3. **IMPORTANT card:** a straight left edge for the gold bar (no rounding on the left corners; right corners stay rounded).
4. **Wish list runs off the bottom of the screen (bug):** the wish list column sticks while the list scrolls, so when it is taller than the window its bottom (totals, "Open your wish list") can't be reached. Fix in `v5.css`: the column is never taller than the window below its sticky top, and scrolls inside itself when it needs to.
5. **Child table headings overflow (bug):** on screens narrower than about 1900px, "School assigned ECA" and "HeadStart Academy" are wider than their 130px columns, so they overlap each other and run into the "How it works" panel. Fix: the headings wrap within their columns; the columns flex (fixed only where the controls need it, so header and rows stay lined up) and the whole table fits its box down to 760px wide; below that, each child row stacks. The switch to stacking follows the width the table actually has (a CSS container query), not the screen width, because the "How it works" panel beside it changes how much room it gets. Also on narrow tables (under 1100px) the two tick boxes were given the same grid cell and the same "School-assigned place:" label; each now gets its own place and its own label ("School assigned ECA", "HeadStart Academy").

G checks:
- [ ] Intro: heading with the gold bar like the rest of the site, no small label above; words aligned to the top of the 16:9 craft photo.
- [ ] The IMPORTANT card's gold bar has a straight left edge.
- [ ] On a laptop screen, pick a few activities so the wish list is long: you can scroll it to its bottom and reach "Open your wish list".
- [ ] Add a second child on your Mac screen: the column headings stay inside their columns; on a phone both tick boxes show with their own labels.

### Follow-ups (not this round)
- **Private lessons:** leave out for now; Jeremy confirms later whether to show one card on how to book them.
- Term 1 totals show `#VALUE!` on some outside-provider rows (Beyond Books, Graphic Design and others). Not shown: the browser uses Terms 2 & 3.

### Out of scope this round
Editing the master sheet; deploying the script on the master (a later step before launch); Category, Provider and description content (the ECA team's); the live demo page's Divi row and hero text (Jeremy); booking or availability from Engage.

### Risks & rollback
- **School data in a personal Drive:** the copy is named "DELETE AFTER TESTING" and is deleted once the connection is moved to the school account.
- **The test script runs as Jeremy's personal account.** At launch it moves to communications.north@headstartphuket.com (decided 15 Dec), so it doesn't depend on a personal account.
- **The web app address is public.** Anyone with it gets the same public columns parents see on the site, nothing more. The address isn't shown on the site: WordPress fetches it on the server.
- **A column is renamed or moved:** the script's header check fails, WordPress keeps serving the last good copy with "may be out of date", and the settings page shows the error.
- **Google quotas:** WordPress calls the script at most every 10 minutes per cache miss, well within Apps Script's daily limits.
- **A sheet mistake reaches parents within about 10 minutes:** mitigated by the converter's rules, "TBC" for unreadable fees, and the data check.
- **Caching:** `/wp-json/` isn't page-cached by WP Super Cache or Cloudflare APO; the page HTML is cached as normal and data loads after it.
- **Rollback:** reinstall 0.2.0 (zip in `dist/`), or clear the address in settings to fall back to the snapshot. Nothing in the sheet changes.

### Automated tests (Gate 4)
- `php -l` on the plugin PHP (Local's PHP 8.2); `npm test`; `tsc -b`.
- Apps Script: a fetch of the web app address returns 200 JSON; both campuses present; row counts match the copy; no column outside the allowed list; 10 sample activities match the copy.
- New unit tests for `feed.ts`, from real rows: Primary/Secondary merge (PISAC Athletics & Games), differing pair flagged (Swim Silver 15,000 vs 10,000), `16;30` time, TRUE/FALSE and 1/0 ticks, private lessons left out, `#N/A` fee → TBC, publish rule, academy tick behaviour, a bad header → rejected.
- Unit tests for the data check: ticks vs title both ways (U11 basketball as it was on 11 Dec: Year 6 missing, 9–13 extra).
- Endpoint checks on `headstart.local`:
  - no address set → 404 `not_configured`, page still loads from the snapshot;
  - address set → 200 with data; a second call within 10 minutes → same `fetchedAt`;
  - broken address → 200 with the last good data at once; the settings page shows the error (`stale: true` once the copy is a day old);
  - a non-`script.google.com` address is refused on save;
  - `/eca-planner-plugin/` → 200, loads `eca-planner.js` 0.3.0, no bar under the hero.

### UAT checklist (Gate 5)
- [ ] No bar under the hero; `notice="1"` brings it back.
- [ ] Settings → ECA Catalog Browser: paste the script address, save, see the fetch time and counts.
- [ ] Change one activity's time in the **test copy**: the local site shows it within about 10 minutes.
- [ ] PISAC Athletics & Games shows once, for Years 4 to 9.
- [ ] Swim Gold Thursday and Friday sessions appear.
- [ ] Private lessons don't appear.
- [ ] The academy tick box does what was decided, per child.
- [ ] With the address broken on purpose, the page still works and says the list may be out of date.
- [ ] The script's JSON (open the address in a browser) has no staff, accounting or hours data.
- [ ] A wish list made on 0.2.0 is still there after updating.
- [ ] The rebuilt check sheet is clear enough to send to the ECA team.

F checks:
- [ ] Scroll the activity list past cards marked "Clashes with …": the navy day bar stays on top of the red badges, on desktop and phone.
- [ ] The intro section shows above the browser: words left, photo right on desktop; photo under the words on a phone.
- [ ] The booking note carries a large IMPORTANT chip that stands out at a glance.
- [ ] `intro="0"` hides it; a page with no `intro_image` shows the words full width.

### Deploy notes (later, with the combined pack for Nick)
- Only when Jeremy says the combined pack is done, and after a fresh live export (newest backup is 23 Nov).
- Before launch: deploy the script on the master as communications.north@headstartphuket.com, put that address in Settings → ECA Catalog Browser on live, and delete the test copy.
- Replace the plugin with `headstart-eca-planner-0.3.0.zip`; Settings → Permalinks → Save (new REST route); purge WP Super Cache and Cloudflare APO for the page.
- Smoke check: `/wp-json/hs/v1/eca-sheets` returns data with today's `fetchedAt`; the page shows today's list and no bar.

### Decisions
- Academy tick box: works like the School assigned ECA box (Jeremy, 15 Dec).
- Publish rule: keep leaving out Cancelled and Remove ECA rows (Claude's default, 15 Dec; Jeremy can change it).
- Script owner at launch: communications.north@headstartphuket.com (Jeremy, 15 Dec).
- Private lessons: follow-up, Jeremy to confirm.
- Still with the ECA team: academy package rows, Category, Provider, descriptions, the two missing extra-ECA fees.
