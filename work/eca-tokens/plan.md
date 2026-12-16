# Plan: ECA Catalog Browser reads V2 design tokens (0.4.0)

- Task: `feat/eca-tokens` · opened 2026-12-16
- Live baseline (Gate 1): `Site-Scripts/live-site-backups-2026-11-23` (it holds no plugins; the plugin baseline is Nick's live 0.3.1, now in `Site-Scripts/plugins/headstart-eca-planner/`)
- Roadmap: none yet. This is Jeremy's pick "A: plugin reads tokens" from the V2 ECA report on 16 Dec 2026, so the planner looks right on the V2 rebuild.

> Approval locks this file. Any edit after approval blocks code commits until the user approves again.

## In plain English
The ECA Catalog Browser gets its colours, corners, shadows and the position of its sticky bars from named settings ("tokens") instead of fixed values. On the V2 rebuild, those settings come from V2's design system, so the planner matches the rest of V2 and its sticky bars sit right under V2's header. On the live site nothing changes: each setting falls back to today's value. Text sizes are not part of this change. What could go wrong: a colour I map wrongly shows up on V2 only, and live stays as it is. The before/after screenshots below catch that.

## Problem / goal
The V2 ECA chat compared the plugin with V2's tokens on 16 Dec:
- **Colours:** five colour variables are slightly off: `--navy-2`, `--ink`, `--gold-soft`, `--green`, `--red`. About ten colours are written straight into the CSS, the main ones being `#a9c2dc` (51×), `#cfe0f0` (30×), `#f5c24a` (14×) and `#8a5a00`, which is gold text Jeremy dislikes.
- **Corners and shadows:** thirteen different corner radii where V2 uses 6/12/16/pill, and 23 custom shadows where V2 has Shadow 1/2/3.
- **Sticky bars:** the offsets are fixed at 88–162px. V2's header is 44px on desktop and 64px on phones, plus the 32px admin bar, so page content shows through above the sticky bars.
- **Fonts:** no Thai fallbacks.

Also from Nick's 0.3.1: he changed the bundled backup list inside the built `assets/eca-planner.js` by hand, in commit 2de1aa8, to drop internal rows and row numbers. Our build script doesn't do that yet, so the next build would undo his fix. Our app's build also still writes to the old `work/eca-planner/plugin/` folder, which is now archived.

## Proposed changes
**work/eca-planner/app/package.json**
- `build:plugin` writes to `../../../Site-Scripts/plugins/headstart-eca-planner/assets`, the plugin's new home. The React source stays in `work/eca-planner/app/`. It's on `main` now, and moving 69 files would add risk for no gain.

**work/eca-planner/app/src/data/feed-snapshot.json**, the bundled backup list, and a new script **work/eca-planner/scripts/filter_snapshot.py** that cleans it
- The script drops internal rows with Nick's rules from `hs_eca_planner_is_internal_row()`:
  - `type` contains "duty"
  - `section` matches rainy day / staff dut / for parents / leadership / starts "eca monitoring"
  - `title` matches leadership / lead / meeting / monitoring
- Drops the `row` number.
- Check: the bundled list in our rebuilt JS has the same rows as the one in Nick's 0.3.1 file.

**work/eca-planner/app/src/v5.css** (the only stylesheet the plugin uses)
- One token block on `#hs-eca-planner`. Each plugin variable reads a V2 token, with today's value as the fallback:
  - `--navy: var(--hsds-navy-700, #003057)`
  - `--navy-2: var(--hsds-navy-600, #0a4377)`
  - `--ink: var(--hsds-text-default, #4a5568)`
  - `--gold: var(--hsds-gold-400, #f0b323)`
  - `--gold-soft: var(--hsds-gold-50, #fdf3da)`
  - `--green` → V2's success text, `--red` → V2's error text
  - `--line`, `--soft` and the slate greys → V2's border, surface and slate tokens
  - The exact V2 token names are checked against V2's style guide (`HeadStart-V2/docs/style-guide.html`) while building, and listed in the commit.
- Hard-coded colours become variables with today's value as the fallback:
  - `#a9c2dc` → `--navy-200`
  - `#cfe0f0` → `--navy-100`
  - `#f5c24a` → `--gold-300`
  - `#8a5a00` and `#7a4f00` → `--gold-text`
  - `#64748b`, `#94a3b8`, `#cbd5e1` → slate tokens
  - `#f1d5cf` and `#ffd3c9` (clash pink) → `--red-soft`
  - `#fff` and `#000` stay as they are
- Corners: `--radius-s` (4–6px), `--radius-m` (10–14px), `--radius-l` (16–20px), `--radius-pill` (50px). Each falls back to the exact value used today at that spot, so live is unchanged. On V2 they become 6/12/16/pill.
- Shadows: the 23 shadows map to `--shadow-1/2/3` by size, each falling back to today's exact shadow.
- Sticky bars: every fixed `top:` for a sticky bar becomes `calc(var(--hs-eca-sticky-top, 88px) + <today's extra>)`, so live keeps 88/90/96/130/140/150/158/162px. V2 sets `--hs-eca-sticky-top` itself, in its own CSS, never in the plugin. Its value is `calc(var(--wp-admin--admin-bar--height, 0px) + var(--hsds-header-strip))` on desktop and 64px on phones.
- Fonts: `--head` and `--body` read `--hsds-font-heading` and `--hsds-font-body` first, with today's stacks plus the Thai fallbacks Prompt and Noto Sans Thai.
- Print styles are left alone. The printed timetable stays black on white.

**Not in this task:** text sizes. The 16px base and the 12px minimum are visible changes. I'll take before/after screenshots of them for Jeremy afterwards, and if he wants them, they go in a follow-up.

**Site-Scripts/plugins/headstart-eca-planner/**
- `assets/eca-planner.js` and `assets/eca-planner.css` are rebuilt.
- `headstart-eca-planner.php`: Version and `HS_ECA_PLANNER_VERSION` become 0.4.0. That's the version string only; Nick's PHP is otherwise untouched.
- `readme.txt`: 0.4.0 changelog entry.

## Risks & rollback
- **Live looks different:** every token has today's value as its fallback, and live has no `--hsds-*` tokens, so live should look identical. Check: screenshots of the planner before and after on `headstart.local` at 1440, 768 and 375px, compared by eye and with a pixel diff.
- **V2 colour mapped wrongly:** shows only on V2. The V2 ECA chat checks it on `headstart-v2.local/eca-planner-test/`.
- **Rebuild changes more than CSS:** the JS is rebuilt from our source plus the data fix. Check: the bundled list matches Nick's (same row count and same titles). The PHP isn't rebuilt.
- **Caching:** the plugin's assets load with `?ver=0.4.0`, so browsers and Cloudflare get the new files. Purge WP Super Cache and Cloudflare APO after deploy anyway.
- **Rollback:** Nick puts the 0.3.1 files back from `rollback/`, or from the live folder he downloads first.

## Testing strategy
### Automated (Gate 4)
- `tools/hs lint`: PHP and JS in the plugin.
- `npm test` in `work/eca-planner/app`: the planner's tests pass. The 3 old `App.test.tsx` failures in the retired app are reported, not fixed.
- `scripts/filter_snapshot.py` test: internal rows are dropped (one test row for each rule), and no `row` key remains in `feed-snapshot.json`.
- `grep`: no hard-coded hex colours left in `v5.css` outside the token block and the print styles.
- Page checks on `http://headstart.local`:
  - the planner page returns 200 and loads `eca-planner.css?ver=0.4.0`
  - `/wp-json/hs/v1/eca-sheets` returns 200
- Pixel diff of the planner on `headstart.local`, 0.3.1 against 0.4.0, at 1440, 768 and 375px: no visible difference.

### UAT checklist for the user (Gate 5)
- [ ] `headstart.local` planner page: looks the same as before (side-by-side screenshots provided). Check the day bar, cards, wish list, clash badge and the print preview.
- [ ] `headstart-v2.local/eca-planner-test/` (installed by the V2 ECA chat): colours, corners and shadows match V2. The sticky bars sit right under V2's header on desktop and phone, with no gap.
- [ ] The text-size before/after screenshots are seen, and the choice is noted (separate follow-up).

## Deployment notes for the dev (Gate 7)
- Replace these files in `wp-content/plugins/headstart-eca-planner/`: `assets/eca-planner.js`, `assets/eca-planner.css`, `headstart-eca-planner.php` (version string only) and `readme.txt`. Download the live folder first as the rollback.
- No permalink flush. No settings change.
- Purge WP Super Cache and Cloudflare APO for the planner page.
- Smoke check:
  - the planner page loads `?ver=0.4.0` and looks unchanged
  - `/wp-json/hs/v1/eca-sheets` returns `"stale": false`
