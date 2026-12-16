=== HeadStart ECA Catalog Browser ===
Version: 0.4.0
Requires at least: 6.0
Requires PHP: 7.4

Parent-facing ECA Catalog Browser for headstartphuket.com.

== What it does ==
Parents choose campus and year group (one or more children), narrow the ECA list by interests,
free days and kind of activity, add activities to a wish list (clashes are blocked and offered as a
swap), see their week and estimated term fees, and print the wish list as a week timetable.
All bookings are made in the Engage Parent Portal. The term shown is set in the app (CURRENT_TERM).

== Use ==
1. Upload and activate the plugin.
2. On a page (Divi: full-width row, Code module) add:  [hs_eca_planner]
   Optional: intro_image="<media ID or URL>" sets the intro photo; intro="0" hides the intro.
   Optional: [hs_eca_planner notice="1"] shows the ECA lead's note above the browser (off by default).
   Connect the sheet: Settings → ECA Catalog Browser → paste the Apps Script web app address
   (the script is EcaFeed.gs in the ECA master sheet's Apps Script project). Leave it empty to use the bundled list.
3. Purge WP Super Cache and Cloudflare for that page after publishing.

== Data and privacy ==
- Activity data comes from the ECA sheet through a Google Apps Script web app that returns only the
  public columns (no staff names, Engage status, hours or accounting codes). WordPress fetches it on the
  server, keeps the last good copy (option hs_eca_sheets_last_good) and serves that at once; when it is over
  10 minutes old a fresh copy is fetched in the background (WP-Cron), because Google takes about 15 seconds.
  Route: GET /wp-json/hs/v1/eca-sheets (public, read-only, no input). Without an address the browser uses a
  bundled copy of the sheet (15 Dec 2026).
- Nothing about families is sent to or stored on the server. Each family's plan is kept only in their own browser
  (localStorage) and can be cleared from the page.
- The page is set to noindex while this is a demo (filter: hs_eca_planner_noindex).
- Fonts and colours come from the site theme (Montserrat / Open Sans).

== Files ==
- headstart-eca-planner.php: shortcode, asset loading (only on pages using the shortcode), noindex.
- assets/eca-planner.js, assets/eca-planner.css: the built app (React), all styles scoped to the planner.
- uninstall.php: removes the sheet address, the last check, the saved copies, the transients and the refresh event.

== Credits ==
Based on the HeadStart ECA Picker built by a HeadStart parent (github.com/damuraiz/headstart-dashboard),
used and adapted with their permission.

== Changelog ==
= 0.4.0 (16 Dec 2026) =
- Styles read the site's design tokens when it has them (the V2 rebuild's --hsds-* colours, corners, shadows and fonts),
  with today's values as fallbacks, so a site without them looks exactly as before. Sticky bars follow
  --hs-eca-sticky-top (default 88px), which a theme can set to its header height. Thai font fallbacks added.
  The bundled list is now cleaned at build time with the 0.3.1 rules, so rebuilds keep internal rows out.
= 0.3.1 (16 Dec 2026) =
- Review fixes. The REST route never fetches from Google inside a visitor's request: with no saved copy it schedules a
  WP-Cron fetch and answers 503 at once. Saving a new script address keeps the last good copy (only the 10-minute marker
  and the last-check line are cleared). Internal rows (staff duties, pastoral meetings, ECA monitoring, rainy-day cover) and
  the sheet row number are removed when a feed is saved, so /wp-json/hs/v1/eca-sheets is public-safe; the bundled list is
  filtered the same way. Fetch timeout 30 s. Scripts and styles load only on single pages.
= 0.3.0 (15 Dec 2026) =
- Reads the ECA sheet live through a Google Apps Script web app; Settings → ECA Catalog Browser page with Fetch now.
- Notice bar off by default (notice="1" brings it back).
- Intro above the browser, words left and photo right, with a large IMPORTANT note that nothing is booked here.
  [hs_eca_planner intro_image="<media ID or URL>"] sets the photo; intro="0" hides the intro.
- The sticky day bar now stays on top of the red "Clashes with" badges.
- The wish list column scrolls inside itself when it is taller than the window.
- The child table fits laptop screens; it stacks each child when the table is narrow.
- "Enrolled in a HeadStart Academy" tick box per child: Academy sessions show only when ticked.
- One activity per Unique Code (Primary and Secondary rows merged, with all their years).
- Times written 16;30 or 15.30 are read; private lessons and academy package rows already listed day by day are left out.
= 0.2.0 (11 Dec 2026) =
- ECA team feedback: renamed ECA Catalog Browser; new notice text; one term (no term switch); "wish list" instead of
  booking wording; "School assigned ECA" label and tooltip; day filter counts follow the other filters; no counts on
  category tiles; compact cards with Details on desktop; printed wish list is a timetable; data from the 11 Dec sheet;
  render-once fix from live. Also: day filter fix, one printable week timetable.
= 0.1.0 (24 Nov 2026) =
- First demo.
