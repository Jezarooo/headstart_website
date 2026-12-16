# ECA Catalog Browser reads V2 design tokens (0.4.0) — dev notes

Package `eca-tokens-2026-12-16.zip` · 2026-12-16 · branch `feat/eca-tokens`

## Problem
The ECA Catalog Browser's stylesheet (`assets/eca-planner.css`, built from the React app's `v5.css`) used fixed colours, corner radii, shadows and fonts, and its sticky bars were pinned at fixed offsets (88–162px) that match the live header only. On the Divi 5 rebuild (V2) the planner didn't match the design system, and content showed through above the sticky bars because V2's header is 44px on desktop and 64px on phones.

Also: your 0.3.1 fix to the bundled list inside `assets/eca-planner.js` (2de1aa8, internal rows and row numbers removed) was a hand edit to built code, so our next build would have undone it.

## Change
- **CSS only reads variables now.** Every colour, radius, shadow and font in `eca-planner.css` reads a design token first and falls back to the exact 0.3.1 value, e.g. `--navy: var(--hsds-navy-700, #003057)`. Live has no `--hsds-*` tokens, so **live renders exactly as 0.3.1**: screenshots at 1440, 768 and 375px were pixel-identical.
- **Sticky offsets** are `calc(var(--hs-eca-sticky-top, 88px) + <old gap>)`. Live doesn't set `--hs-eca-sticky-top`, so it keeps 88/90/96/130/150/158/162px. V2 sets it in its own CSS.
- **Fonts** gain the Thai fallbacks Prompt and Noto Sans Thai after Montserrat and Open Sans. No font is loaded by the plugin.
- **`eca-planner.js`** is a rebuild from our source with your internal-row filter now applied to the bundled list at build time. The bundled rows match your 0.3.1 list row for row: 395 Chaofah City, 322 Cherngtalay, no `row` keys. The minified names differ; the behaviour doesn't.
- **`headstart-eca-planner.php`**: only the version, `0.3.1` → `0.4.0` in the header and in `HS_ECA_PLANNER_VERSION`. All your 0.3.1 PHP is untouched. Assets still version by `filemtime`.
- **`readme.txt`**: version and a 0.4.0 changelog entry.
- Unchanged: `intro/eca-intro.css`, `uninstall.php`, all `index.php`, the REST route, settings and options. No text-size changes (that's a later, visible change).
- Source of truth from now on: our repo keeps the plugin in `Site-Scripts/plugins/headstart-eca-planner/`, copied from your live 0.3.1 (firedev/headstart-wp 793b7e0, without the `._*` files).

## Files
| File in package | Change | Goes on live as | Previous version |
|---|---|---|---|
| files/plugins/headstart-eca-planner/assets/eca-planner.css | modified | `wp-content/plugins/headstart-eca-planner/assets/eca-planner.css` | — no live copy in Site-Scripts/live-site-backups-2026-11-23: download `wp-content/plugins/headstart-eca-planner/` from live before replacing |
| files/plugins/headstart-eca-planner/assets/eca-planner.js | modified | `wp-content/plugins/headstart-eca-planner/assets/eca-planner.js` | — no live copy in Site-Scripts/live-site-backups-2026-11-23: download `wp-content/plugins/headstart-eca-planner/` from live before replacing |
| files/plugins/headstart-eca-planner/headstart-eca-planner.php | modified | `wp-content/plugins/headstart-eca-planner/headstart-eca-planner.php` | — no live copy in Site-Scripts/live-site-backups-2026-11-23: download `wp-content/plugins/headstart-eca-planner/` from live before replacing |
| files/plugins/headstart-eca-planner/readme.txt | modified | `wp-content/plugins/headstart-eca-planner/readme.txt` | — no live copy in Site-Scripts/live-site-backups-2026-11-23: download `wp-content/plugins/headstart-eca-planner/` from live before replacing |

## Watch out for
- Replace the four files in place inside `wp-content/plugins/headstart-eca-planner/`. No activation, no permalink flush, no settings change.
- Don't copy any macOS `._*` files across.
- Purge WP Super Cache and Cloudflare APO after deploying if URLs, redirects or page output changed.
- Cloudflare challenges plain `curl` (403); send a browser user agent when checking.

## Quick check after deploy (optional)
- The demo page loads `eca-planner.css?ver=<new filemtime>` and looks the same as before: hero, intro, day bar, cards, wish list and print preview.
- `View source`: `eca-planner.css` contains `--hsds-navy-700`.
- `https://headstartphuket.com/wp-json/hs/v1/eca-sheets` still returns `"stale": false`.

## Previous version
`rollback/` is empty: our live backups don't hold plugins yet. Live today is your 0.3.1 (firedev/headstart-wp 793b7e0), so the rollback is those four files from your repo, or the folder you download first.
