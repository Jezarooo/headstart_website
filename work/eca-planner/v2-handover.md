# ECA Catalog Browser 0.3.0: test on V2

For the V2 chat (`~/Desktop/Websites/HeadStart-V2`, site `headstart-v2.local`). This repo doesn't do V2 work; follow V2's own rules and gates. Nothing here goes to the live site.

## What it is
A standalone WordPress plugin, `headstart-eca-planner` 0.3.0, shortcode `[hs_eca_planner]`. It passed UAT on the maintenance site (`headstart.local`) on 16 Dec 2026. It reads the ECA master sheet through a Google Apps Script web app, keeps the last good copy, and refreshes in the background every 10 minutes.

## Files
- Plugin zip: `~/Desktop/Websites/HeadStart/work/eca-planner/dist/headstart-eca-planner-0.3.0.zip`. The folder it was built from is `work/eca-planner/plugin/headstart-eca-planner/`. Read both; don't edit them from V2.
- Plugin readme (shortcode options, changelog): `plugin/headstart-eca-planner/readme.txt` in the same folder.

## Install
1. Plugins → Add New → Upload, choose the zip, activate.
2. Settings → Permalinks → Save (the plugin adds the REST route `/wp-json/hs/v1/eca-sheets`).
3. Settings → ECA Catalog Browser: paste the feed address below and save. The page shows the fetch time and row counts. Google takes about 15 seconds the first time.
   `https://script.google.com/macros/s/AKfycbxV_KSJ3sL64ym4Lwz5AuwNsL14GWQZLcAvgjvqimG1A0K5NJWI-avckiTS63CWPjMTqQ/exec`
   This is the live master sheet's feed (read only, runs as communications.north@headstartphuket.com). On 16 Dec it gave 473 Chaofah and 388 Cherngtalay rows. Without an address the plugin shows its bundled snapshot.
4. Make a page with the shortcode. In Divi 5, a Code module in a full-width row.

## Shortcode options
- `intro_image`: a media library ID or an image URL for the photo beside the intro. On `headstart.local` it is media 990185, `HeadStart-Phuket_Chaofah-Campus_ECAs_Half-Term-Mini-Camp_0003.webp` (two girls with craft work). **V2's media IDs differ**: find that file in V2's library and use its ID.
- `intro="0"` hides the intro section. With no `intro_image`, the words go full width.
- `notice="1"` brings back the bar under the hero (off by default).

## What to check on V2
1. The intro: bordered heading, text, IMPORTANT card and photo side by side; the card's bottom level with the photo's bottom; photo under the words on a phone. The heading follows the maintenance site's style (1.6rem Montserrat, gold left border). If V2's heading style differs, note it; the plugin's CSS is in `intro/eca-intro.css`.
2. The browser loads with today's data (Settings page shows today's fetch time).
3. Scroll past "Clashes with …" cards: the navy day bar stays on top.
4. Add 2 or 3 children: the table headings stay inside the box at laptop width.
5. Add about 12 wish-list activities: the list scrolls inside itself.
6. V2's theme, fonts and header don't break the layout (sticky bars sit under V2's header; nothing hidden behind it).
7. `/wp-json/hs/v1/eca-sheets` returns data with `"stale": false`.

Report back to the maintenance chat (eca-planner · Build) with what worked, what didn't, and screenshots of anything that looks off. Fixes to the plugin are made in this repo, not on V2.
