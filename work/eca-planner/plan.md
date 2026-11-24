# Plan: ECA planner on headstartphuket.com with live sheet data

- Task: `feat/eca-planner` · opened 2026-11-24
- Live baseline (Gate 1): `Site-Scripts/live-site-backups-2026-11-23`
- Roadmap: `eca-planner`

> Approval locks this file. Any edit after approval blocks code commits until the user approves again.

## In plain English
Parents get an official ECA planner on the school website, on its own page with the normal header and footer. They add each child, see only the activities that child can take on their campus, spot clashes, and get a fee estimate. The activity list is read from the school's live ECA Google Sheets, so it is never more than about 10 minutes behind what staff type. Booking still happens in Engage (the Parent Portal); this page only helps families plan. If the sheets can't be reached, the page keeps showing the last good copy. A typing mistake in a sheet will now reach parents within minutes, which is the trade-off for being live.

## Problem / goal
A HeadStart parent built a good ECA planner (github.com/damuraiz/headstart-dashboard, live at headstart.dnx.team, use and changes approved by the parent). It reads a **snapshot** of the sheets that someone has to refresh and redeploy by hand, so it falls behind. It also has two values written in as fixed numbers that are already wrong:
- the term is always "Term 1", but the Chaofah sheet has already moved to **Terms 2&3**;
- the extra-session fee is always **5,000 THB**, but Chaofah's sheet now says **6,750 THB**, so Chaofah fee estimates are wrong today.

Goal: host it on headstartphuket.com as an official page, feed it live data from the sheets, read the term and fee rules from the sheets instead of fixed values, and give it school branding. Engage integration (places left, Book in Engage) is **not** in this task; it gets its own roadmap item once we know what Engage's API allows.

## Proposed changes

### 1. App source: `apps-src/eca-planner/` (new, tracked, never shipped)
- Copy of the parent's repo at commit `f3ce509`, with a `SOURCE.md` recording where it came from, the parent's permission and their credit.
- **Data: snapshot to live.** Remove the bundled `activities.generated.json`. On load, the app fetches the endpoint below (step 3) and runs the parent's existing row-cleaning code (`normalizeRows` from `scripts/sync-data.mjs`, moved into `src/lib/normalize.ts` so the browser can use it). It's the same tested code, just run on live data.
- **Term and fees from the sheet.** Parse each group header (e.g. "…additional enrolments will have a Term fee of 6,750 THB for Terms 2&3") for the fee and term per campus and group. Replace `EXTRA_HEADSTART_FEE` and the fixed "Term 1" with those values. The `quotaExplanation` text in all languages becomes a template with `{fee}`. If a header can't be read, the app shows "fee TBC" rather than guessing.
- **Saved plans stay safe.** The parent's "this activity was removed" warning used snapshot history. Instead, the app stores the title, day and fee of each selected activity in the browser and warns when the live list no longer matches.
- **Branding and copy:** remove "Unofficial", use the site fonts and colours (navy, gold, the `hs-shared-close` pill), credit the parent in the footer, and keep only the 7 real languages (drop Klingon, Quenya, pirate, Latin, High Valyrian). Change `APP_URL` to the new page. The Parent Portal link stays.
- **Build:** Vite builds the app as a library with fixed file names: `eca-planner.js` and `eca-planner.css`. The app mounts into `#hs-eca-planner` instead of taking over the whole page, and its CSS is scoped under that ID so it can't restyle the site header or footer.
- `npm run build:site` copies the output to `Site-Scripts/apps/eca-planner/` and to the local site's `wp-content/uploads/hs-apps/eca-planner/` so headstart.local shows it.

### 2. Built files: `Site-Scripts/apps/eca-planner/eca-planner.js` and `.css` (new, shipped)
The only front-end files that go live. The dev uploads them to `wp-content/uploads/hs-apps/eca-planner/`.

### 3. `Site-Scripts/php/eca-planner.code-snippets.php` (new Code Snippet)
- **REST route** `GET /wp-json/hs/v1/eca-sheets`: fetches both campus sheets server-side with `wp_remote_get` (gviz CSV, same IDs and tab as the parent's script) and returns `{ fetchedAt, stale, campuses: { chaofah: "<csv>", cherngtalay: "<csv>" } }`.
  - It caches the result for **10 minutes** (transient `hs_eca_sheets`) and keeps a **last good copy** (option `hs_eca_sheets_last_good`, not autoloaded). If Google fails or returns something that isn't CSV, it serves the last good copy with `stale: true`.
  - It sends a `Cache-Control: public, max-age=300` header.
  - It accepts no input. The sheet IDs are fixed in the snippet, so the route can't be used to fetch anything else.
- **Shortcode** `[hs_eca_planner]`: prints `<div id="hs-eca-planner">`, a loading message and a `<noscript>` link to the Parent Portal. It loads the JS and CSS only on pages that use it, with `?ver=` set from the file's modified time, so a new build busts caches.
- New DB keys: the transient `hs_eca_sheets` and the option `hs_eca_sheets_last_good`. No rewrite rules and no post meta.

### 4. Page (made on live, not code)
A new page `/en/eca-planner/` built in Divi: a short intro, the `[hs_eca_planner]` shortcode in a Code module, then a "How to book in Engage" panel. The layout is agreed from the local previews first (step 5).

### 5. Layout previews (before UAT)
Build the page on headstart.local and check it at desktop, tablet (768) and phone (375) widths in the browser pane. Fix spacing and colours on the page and in the app CSS, and share screenshots so you can sign off the layout.

### 6. `tools/hs` (small tooling change)
Handover skips `apps-src/` so the package contains only the built files and the snippet. Add a test in `tools/tests/hs-tests.sh`. JS lint skips the minified `Site-Scripts/apps/` bundle; the app's own TypeScript checks and tests cover it.

## Risks & rollback
- **Sheet mistakes go live quickly.** Mitigation: rows with errors are hidden or shown as TBC (the parent's rules), missing fees show "fee TBC", and the page always says Engage is the official booking record.
- **Sheet layout or tab changes** (e.g. a new term tab with a different `gid`). The endpoint keeps serving the last good copy with `stale: true`, and the app shows a "list may be out of date" notice. Fix: update the IDs in the snippet. A later improvement could let staff set the tab in WP admin.
- **Google stops public CSV access**, or the school makes the sheets private. Same fallback as above. Longer-term fix: a Google service account. Not needed today: both sheets returned 200.
- **Caching:** the REST route isn't page-cached by WP Super Cache or Cloudflare APO, so the 10-minute transient is the only cache. The page HTML is cached as normal, which is fine because the data loads after the page.
- **Style leaks:** all app CSS sits under `#hs-eca-planner`. Check the header, footer and menu on the page.
- **Rollback:** deactivate the snippet and unpublish the page. The uploaded bundle is harmless without the snippet and can be deleted afterwards. Nothing else on the site depends on it.

## Testing strategy
### Automated (Gate 4)
- `tools/hs lint` (PHP lint on the snippet).
- In `apps-src/eca-planner`: `npm test` (the parent's suite plus new tests for fee and term header parsing, using today's real headers, 5,000 Term 1 and 6,750 Terms 2&3, and for an unreadable header giving "TBC"), and `npm run build:site`.
- `tools/tests/hs-tests.sh` for the handover change.
- Endpoint checks against headstart.local:
  - `GET /wp-json/hs/v1/eca-sheets` → 200, JSON with both campuses, each over 200 rows.
  - A second call within 10 minutes → served from cache (`fetchedAt` unchanged).
  - With the sheet ID temporarily broken locally → 200 with `stale: true` and the last good data.
  - `GET /en/eca-planner/` → 200, with `eca-planner.js` loaded.
  - Any other page → bundle not loaded.

### UAT checklist for the user (Gate 5)
- [ ] `/en/eca-planner/` on headstart.local shows the site header and footer, the intro and the planner, with no layout break at desktop, tablet and phone sizes.
- [ ] Add a Chaofah Year 4 child: only Chaofah activities for Year 4 show; the term reads "Terms 2&3"; the third free-quota ECA is priced 6,750 THB.
- [ ] Add a Cherngtalay child: the term reads "Term 1"; the third free-quota ECA is priced 5,000 THB.
- [ ] Pick two activities at the same time: the clash warning appears.
- [ ] Change a test activity's day in a copy of the sheet (or ask me to point local at a test copy): the change shows within about 10 minutes without a rebuild.
- [ ] Reload the page: the children and choices are still there. "Reset" clears them.
- [ ] The language switcher shows the 7 real languages only. Thai and Chinese text display correctly.
- [ ] Download and share work. The share link points to the new page.
- [ ] The Parent Portal and "How to book in Engage" links open the right place.
- [ ] The parent's credit shows in the footer.

## Deployment notes for the dev (Gate 7)
1. Upload `apps/eca-planner/eca-planner.js` and `eca-planner.css` to `wp-content/uploads/hs-apps/eca-planner/` (new folder).
2. Add a new Code Snippet "ECA Planner" from `php/eca-planner.code-snippets.php`, set to run everywhere, and activate it.
3. Create the page `/en/eca-planner/` (layout as agreed in UAT) with `[hs_eca_planner]`, then publish.
4. Permalinks flush: Settings → Permalinks → Save, so the new REST route and page resolve.
5. Purge WP Super Cache and Cloudflare APO.
6. Smoke checks: `https://headstartphuket.com/wp-json/hs/v1/eca-sheets` returns JSON for both campuses, the page loads the planner, and another page does not load the bundle.
7. Later: ask the parent to point `headstart.dnx.team` at the new page, so families who bookmarked it land on the official one.
