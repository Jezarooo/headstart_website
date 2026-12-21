# Nightly sync of event posts from the master calendar's Website feed — dev notes

Package `events-feed-sync-2026-12-21.zip` · 2026-12-21 · branch `feat/events-feed-sync`

## Problem
**How this reaches you: a pull request on `firedev/headstart-wp`, not this zip.** Jeremy and Nick agreed on 21 Dec 2026 that changes go through that repo. This package exists so the site repo's records stay complete; the zip is not being sent. The pull request adds `wp/origin/snippets/new-Events-Calendar--Feed-Sync.php` and is opened only when Jeremy says so.

The `events` posts were loaded once, on 31 Jul 2026, with snippet 30 (Events-Calendar--CSV-Importer, off since 14 Sep). That importer matches on md5(title + start date + campus) in `_hs_import_hash`, so a changed title or date on the sheet makes a second post, and it cannot remove anything. This term's dates have run out.

The master calendar sheet now writes a "Website feed": a CSV with one row per event ticked Parents with Status Confirmed, and a stable `event_id`.

## Change
One new snippet, "Events-Calendar--Feed-Sync" (scope global, priority 10). No existing snippet is edited; snippets 28, 29 and 30 are untouched.

- `hs_efs_parse_csv()` reads the CSV. It refuses the whole feed on a wrong heading row, no valid rows, a repeated `event_id`, or more than 5 invalid rows.
- `hs_efs_plan()` compares the feed with the `events` posts and returns what to add, change, take over and move to the Bin. Posts are matched only by the meta `_hs_feed_event_id`. Events that ended before today (Bangkok) are left alone in both directions. Posts without that meta are never changed.
- `hs_efs_check()` adds the 80% rule: a feed with under 80% of the rows of the last good one is refused.
- `hs_efs_apply()` does the plan: `wp_insert_post`, `wp_update_post`, `update_post_meta`, `wp_trash_post`, `wp_untrash_post`. Nothing is deleted for good. It calls `wp_cache_clear_cache()` when anything changed.
- Title, dates, all-day, times and campus always follow the feed. Category, location, blurb and registration type are written only when the feed has a value. `is_featured`, the thumbnail and the registration links are never written.
- `hs_efs_run_nightly()` on the WP-Cron hook `hs_events_feed_sync_nightly`, daily at 04:00 Asia/Bangkok, scheduled only while "Nightly sync" is ticked and a feed address is set. It never fetches inside a visitor request. A nightly run holds removals above 10 posts or 15% of the upcoming synced posts, whichever is larger.
- Admin page Events Calendar → Sheet sync (`manage_options`, nonce `hs_efs`): Check now (dry run), Apply these changes (re-reads the feed and applies only if the list is unchanged), Check a file instead, Settings, Last runs.
- Stored data: options `hs_events_feed_settings` and `hs_events_feed_log` (not autoloaded), post meta `_hs_feed_event_id`, a per-user transient `hs_efs_file_<user id>` for an uploaded file (30 minutes).

Tested on the local site with the sample feed (570 rows): 325 added in about 10 s; 42 unit tests in `work/events-feed-sync/tests/run.php`.

## Files
| File in package | Change | Goes on live as | Previous version |
|---|---|---|---|
| files/php/events-calendar-feed-sync.code-snippets.php | new | `Code Snippets: events-calendar-feed-sync` | — new: deactivate/remove to roll back |

## Watch out for
- New snippet. Activating it does nothing by itself: the feed address is empty and Nightly sync is off until someone sets them on the Sheet sync page.
- Before the first live run, export the events (Tools → Export → Events Calendar): event posts are only in the database.
- First run: paste the feed address, press Check now, read the list, press Apply, then tick Nightly sync. It creates about 325 posts.
- The two July "School Holidays" posts (14 Dec to 1 Jan) will show beside the feed's own until 1 Jan. The check lists them as possible doubles; bin them by hand.
- No permalink flush, no database tables.
- Questions for Nick: does the Cloudflare plugin purge the pages that hold the Important Dates sidebar when an `events` post is created, changed or binned? If not, the sync needs to ask for a purge. Is 04:00 Bangkok a good time for the server?
- Purge WP Super Cache and Cloudflare APO after deploying if URLs, redirects or page output changed.
- Cloudflare challenges plain `curl` (403); send a browser user agent when checking.

## Quick check after deploy (optional)
`wp eval 'var_dump(function_exists("hs_efs_check"));'` gives `bool(true)`. wp-admin → Events Calendar → Sheet sync opens and says "0 events here come from the sheet" before the first run.

## Previous version
`rollback/` holds the live files as they were before this change, if you need to revert. Files marked *new* have no previous version: deactivate them instead.
