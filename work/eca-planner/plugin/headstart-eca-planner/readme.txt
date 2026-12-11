=== HeadStart ECA Catalog Browser (demo) ===
Version: 0.2.0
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
   Optional: [hs_eca_planner notice="0"] hides the notice bar.
3. Purge WP Super Cache and Cloudflare for that page after publishing.

== Data and privacy ==
- Activity data is a bundled snapshot of the ECA sheet (11 Dec 2026), without draft activities,
  staff names or internal columns. It does not connect to Google Sheets or Engage.
- Nothing is sent to or stored on the server. Each family's plan is kept only in their own browser
  (localStorage) and can be cleared from the page.
- The page is set to noindex while this is a demo (filter: hs_eca_planner_noindex).
- Fonts and colours come from the site theme (Montserrat / Open Sans).

== Files ==
- headstart-eca-planner.php: shortcode, asset loading (only on pages using the shortcode), noindex.
- assets/eca-planner.js, assets/eca-planner.css: the built app (React), all styles scoped to the planner.
- uninstall.php: nothing to clean up.

== Credits ==
Based on the HeadStart ECA Picker built by a HeadStart parent (github.com/damuraiz/headstart-dashboard),
used and adapted with their permission.

== Changelog ==
0.2.0 (11 Dec 2026) - ECA team feedback: renamed ECA Catalog Browser; new notice text; one term (no
  term switch); "wish list" instead of booking wording; "School assigned ECA" label and tooltip; day
  filter counts follow the other filters; no counts on category tiles; compact cards with Details on
  desktop; printed wish list is a timetable; data from the 11 Dec sheet; render-once fix from live.
0.1.0 (24 Nov 2026) - first demo.
