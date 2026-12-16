# ECA Catalog Browser plugin 0.3.0 — dev notes

Package `eca-planner-2026-12-16.zip` · 2026-12-16 · branch `feat/eca-planner`

Replaces the `headstart-eca-planner` plugin Nick installed for the demo page (https://headstartphuket.com/eca-planner-demo/, behind Cloudflare Access). UAT passed on the local copy of the site on 16 Dec 2026.

## Problem
The demo plugin (0.1.0) showed a fixed list bundled inside the plugin, so every change in the ECA sheet needed a new build. Jeremy's and the ECA team's UAT also asked for layout and wording changes.

## Change
- **Reads the ECA sheet.** A small read-only Apps Script inside the ECA master sheet publishes only the columns parents see (no staff, accounting codes, hours or Engage status). WordPress fetches it on the server, keeps the last good copy in `wp_options` and refreshes it by WP-Cron when it is over 10 minutes old. Visitors never wait on Google after the first fetch. If Google or the sheet fails, the last good copy stays; with no copy at all the browser uses the list bundled in the plugin.
- **New settings page:** Settings → ECA Catalog Browser (administrators only): one box for the script address, the last check's time and row counts, and a "Fetch now" button.
- **New public REST route:** `GET /wp-json/hs/v1/eca-sheets`. No input, read-only, returns the saved copy.
- **Intro section** above the browser (heading, text, IMPORTANT booking note, optional photo), with its own small stylesheet `intro/eca-intro.css`.
- **Browser changes:** Catalog Browser name and wording, per-child "HeadStart Academy" tick box, day bar stays above clash badges, wish list scrolls inside itself, child table fits laptop widths.
- **Nick's fix is included:** `hs_eca_planner_shortcode()` only sets its render-once flag when `in_the_loop()` (headstart-eca-planner.php, about line 98).
- No database tables. Options used: `hs_eca_planner_feed_url`, `hs_eca_planner_feed_status`, `hs_eca_sheets_last_good` (not autoloaded); transients `hs_eca_sheets`, `hs_eca_sheets_first_try`; cron hook `hs_eca_planner_refresh_event`. Uninstall removes all of them.

## Files
| File in package | Change | Goes on live as | Previous version |
|---|---|---|---|
| files/headstart-eca-planner-0.3.0.zip | replaces 0.1.0 | Plugins → Add New → Upload → "Replace current with uploaded" | the copy on live now (see Previous version) |
| files/EcaFeed.gs.txt | for reference only | Already in place: file `EcaFeed.gs` in the ECA master sheet's Apps Script project "Sync", deployed 16 Dec as a web app by communications.north@headstartphuket.com | — |

sha256 of the plugin zip starts `11b29715dd1c894c`.

## Steps on live
1. Download the current `wp-content/plugins/headstart-eca-planner/` folder first (rollback copy).
2. Upload the zip and replace the current plugin.
3. Settings → Permalinks → Save (new REST route).
4. Settings → ECA Catalog Browser: paste this address and save, then "Fetch now". It should say OK with about 473 Chaofah City and 388 Cherngtalay rows (takes about 15 seconds).
   `https://script.google.com/macros/s/AKfycbxV_KSJ3sL64ym4Lwz5AuwNsL14GWQZLcAvgjvqimG1A0K5NJWI-avckiTS63CWPjMTqQ/exec`
5. On the demo page, change the shortcode to `[hs_eca_planner intro_image="ID"]`, where ID is the media library ID of `HeadStart-Phuket_Chaofah-Campus_ECAs_Half-Term-Mini-Camp_0003.webp` (990185 on our local copy of the live database; check by filename).
6. Purge WP Super Cache and Cloudflare APO for the page.

## Watch out for
- **The REST route is public even though the demo page is behind Cloudflare Access.** Once the address is saved, anyone who knows `/wp-json/hs/v1/eca-sheets` can read the activity list and fees (the same data parents will see). If that should wait for launch, add the route to the Access rule or leave the address empty: the browser then shows its bundled list.
- **Pages using the shortcode are noindex,nofollow by default** (right for the demo). At launch, add `add_filter( 'hs_eca_planner_noindex', '__return_false' );` in Code Snippets.
- **Caching:** the REST reply sends `Cache-Control: public, max-age=300`. If Cloudflare is set to cache `/wp-json/`, the list can lag by 5 more minutes; nothing else depends on it.
- **WP-Cron:** the refresh runs on the next request that reaches PHP after the copy is 10 minutes old. With full-page caching on a quiet day the list can lag longer; "Fetch now" forces it. If `DISABLE_WP_CRON` is set, the server's real cron picks it up.
- Only a `https://script.google.com/macros/s/…/exec` address is accepted in the settings box, and the fetch is capped at 5 MB and 60 seconds.
- The feed runs as communications.north@headstartphuket.com. If that account loses access to the sheet, fetches fail and the site keeps its last good copy (the settings page shows the error).
- If the ECA team moves or renames a sheet column, the script stops on purpose with an error naming the column; the site keeps its last good copy.

## Quick check after deploy
- `https://headstartphuket.com/wp-json/hs/v1/eca-sheets` returns JSON with today's `fetchedAt` and `"stale": false`.
- The demo page shows the intro (heading, IMPORTANT card, photo) and the browser lists activities; add a child, pick a year, add two clashing activities and see the clash badge.
- View source: one `<div id="hs-eca-planner"` on the page (Nick's fix still working).

## Previous version
`rollback/` is empty on purpose: the copy on live carries Nick's `in_the_loop()` fix, which our 0.1.0 zip doesn't have, so the safe rollback is the folder downloaded in step 1. To roll back: replace the plugin with that copy. The new options can stay (0.1.0 ignores them) or go by deleting the three `hs_eca_*` options.
