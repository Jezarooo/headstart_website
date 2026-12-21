# Events sync: one On/Off switch at the top of the Sheet sync page — dev notes

Package `events-feed-on-off-switch-2026-12-21.zip` · 2026-12-21 · branch `feat/events-feed-on-off-switch`

## Problem
**This reaches you in pull request `firedev/headstart-wp#47`, not as this zip. The package is the site repo's record.**

There were two switches in two places: the Code Snippets toggle, and a "Nightly sync" tick box at the bottom of Events Calendar → Sheet sync. Jeremy asked for one switch at the top of the page.

## Change
- Setting `nightly` in option `hs_events_feed_settings` is renamed `on` (default 0). `hs_efs_is_on()` reads it.
- Sheet sync page: a status box at the top ("Sync is OFF / ON") with one button, form action `switch`. Each press is written to the run log.
- While off: `hs_efs_schedule()` clears the cron hook, `hs_efs_run_nightly()` returns at once, an `apply` POST is refused before anything is fetched, and the Apply button is not rendered. Check now and Check a file still work.
- While on: Apply works and `hs_efs_schedule()` (on `init`, and straight after a switch or settings save) schedules `hs_events_feed_sync_nightly` for 04:00 Asia/Bangkok.
- The "Nightly sync" row is gone from Settings.
- Unchanged: feed reader, safety checks, matching, add / change / Bin, nightly removal limit.

## Files
| File in package | Change | Goes on live as | Previous version |
|---|---|---|---|
| files/php/events-calendar-feed-sync.code-snippets.php | modified | `Code Snippets: events-calendar-feed-sync` | — no copy in Site-Scripts/live-site-backups-2026-11-23: check live before replacing |

## Watch out for
- This file is the whole new snippet and supersedes the copies in packages `events-feed-sync-2026-12-21` and `events-feed-default-address-2026-12-21`.
- Deploy it **active**. With its own switch off it only adds the admin page; nothing is fetched or changed.
- Turning the switch on starts the nightly run that night, whether or not anyone has pressed Apply.
- Purge WP Super Cache and Cloudflare APO after deploying if URLs, redirects or page output changed.
- Cloudflare challenges plain `curl` (403); send a browser user agent when checking.

## Quick check after deploy (optional)
wp-admin → Events Calendar → Sheet sync shows "Sync is OFF" and "Not scheduled". `wp cron event list` has no `hs_events_feed_sync_nightly`.

## Previous version
`rollback/` holds the live files as they were before this change, if you need to revert. Files marked *new* have no previous version: deactivate them instead.

## Live drift accepted
The only file changed is events-calendar-feed-sync, made today and not on live yet (not in the 23 Nov backup), so there is no live version to drift from. It goes to Nick in pull request firedev/headstart-wp#47.
