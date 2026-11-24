=== HeadStart ECA Planner (demo) ===
Version: 0.1.0
Requires at least: 6.0
Requires PHP: 7.4

Parent-facing ECA planner for headstartphuket.com.

== What it does ==
Parents choose term, campus and year group (one or more children), narrow the ECA list by interests,
free days and kind of activity, add activities (clashes are blocked and offered as a swap), see their
week and estimated term fees, and print a booking checklist to use in Engage. Booking stays in Engage.

== Use ==
1. Upload and activate the plugin.
2. On a page (Divi: full-width row, Code module) add:  [hs_eca_planner]
   Optional: [hs_eca_planner notice="0"] hides the "Preview" notice.
3. Purge WP Super Cache and Cloudflare for that page after publishing.

== Data and privacy ==
- Activity data is a bundled snapshot of the ECA sheet (24 Nov 2026), without draft activities,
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
