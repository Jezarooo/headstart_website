# Plan: Nightly sync of event posts from the master calendar's Website feed

- Task: `feat/events-feed-sync` · opened 2026-12-21
- Live baseline (Gate 1): `Site-Scripts/live-site-backups-2026-11-23` (28 days old), checked against Nick's mirror of live, `firedev/headstart-wp` at `a09a319` (17 Dec 2026). See "Workflow notes".
- Roadmap: item `events-feed-sync`

> Approval locks this file. Any edit after approval blocks code commits until the user approves again.

## In plain English
The school calendar sheet will write a "Website feed" each night: every event ticked Parents with Status Confirmed. A new snippet on the website reads that feed and keeps the event posts in step with it: it adds new events, updates changed ones, and moves to the Bin the ones that have left the feed. You get a page in wp-admin, Events Calendar → Sheet sync, with a "Check now" button that only lists what would change, and an "Apply" button that does it. What could go wrong is losing dates because the feed is broken or half empty, so the sync refuses to change anything when the feed looks wrong, and never deletes outright.

## Problem / goal
This term's dates have run out on the site. The 287 event posts were loaded once, on 31 Jul 2026, with Nick's CSV importer (snippet 30, off since 14 Sep). That importer matches on title + start date + campus, so any later change on the sheet makes a second post, and it cannot remove anything.

The School Calendar project now produces a feed with a stable `event_id` per event. Goal: event posts follow the sheet without anyone uploading files, and you can test the whole thing on `headstart.local` with `~/Desktop/Projects/School Calendar/preview/website-feed-sample.csv` (570 events, 325 of them ending on or after 21 Dec 2026).

Decisions already made (Jeremy, 21 Dec, in the School Calendar session):
- Nightly sync from the feed is the main route. The CSV upload is only a stopgap.
- Code goes to Nick through his repo `firedev/headstart-wp`, not a zip pack.
- Nothing on live, nothing pushed to Nick's repo and no snippet on anywhere but local until Jeremy says so.

## Proposed changes

### New file `Site-Scripts/php/events-calendar-feed-sync.code-snippets.php` (new live snippet "Events-Calendar--Feed-Sync")
No existing snippet is edited. The local loader picks the file up on its own.

**1. The feed.** CSV with this heading row, checked exactly: `event_id, event_title, event_start_date, event_end_date, is_all_day, event_start_time, event_end_time, event_category, event_location, event_blurb, registration_type, target_campus`. Dates `yyyymmdd`, times `HH:MM` or empty, campus `chaofah` / `cherngtalay` / `both`.

**2. Settings** (one option, `hs_events_feed_settings`, not autoloaded):
- Feed address (https). Empty by default: the sheet's "publish to web" address does not exist yet.
- Nightly sync on / off. Off by default, so switching the snippet on does nothing by itself.
- Email for problems (optional).

**3. Matching.** Each post the sync creates carries the meta `_hs_feed_event_id`. That is the only thing it matches on, so a title or date change on the sheet updates the same post.

**4. What one run does**, for events ending today or later only:

| Case | Action |
|---|---|
| In the feed, no post with that `event_id` | Create a published `events` post |
| In the feed, post exists, something differs | Update the post |
| In the feed, its post is in the Bin (event came back) | Restore and update |
| Post made by the sync, not in the feed any more | Move to the Bin |
| Event already over (end date before today) | Nothing, in either direction |
| Post without `_hs_feed_event_id` (hand-made, or from the July import) | Never touched |

- "Remove" is always the Bin, never a permanent delete. Binned posts do not show in the shortcode and can be restored for 30 days.
- **The 287 July posts: not adopted.** I chose "handle only events ending today or later" over adopting by `_hs_import_hash`. All but two of those posts are already over, the feed joins an HSC and HSN pair into one `both` event where the July import made two posts, and titles may have changed since July, so adoption would be partial and unpredictable. The cost: the two "School Holidays" posts (14 Dec to 1 Jan) will sit beside the feed's own School Holidays event until 1 Jan. The check lists them under "Possible doubles" (same title and start date as a feed event) so you can bin them by hand.
- One narrow adoption, so the stopgap upload does not double: when the sync is about to create an event and exactly one unmanaged post has the same title, start date and campus, it takes that post over instead of creating another.

**5. Which fields the sheet controls.**
- Always from the feed: title, start date, end date, all-day, start time, end time, campus. A hand edit to these in WordPress is overwritten at the next sync: change them on the sheet.
- From the feed only when the feed has a value: category, location, blurb, registration type. An empty feed value never wipes something set by hand in WordPress.
- Never touched: featured tick, banner image, registration links, anything else.

**6. Safety checks.** If any of these fail, the run changes nothing at all and records why:
- the feed cannot be fetched, or does not answer 200;
- the heading row is not the expected one;
- there are no valid rows, an `event_id` appears twice, or more than 5 rows are invalid (bad date, end before start, unknown campus, empty title);
- the feed has fewer than 80% of the rows the last good run had.

One more, for removals only: a nightly run will not bin more than 10 posts or 15% of the upcoming synced posts, whichever is larger. It still adds and updates, holds the removals, and says so. An admin can approve held removals from the page after reading the list.

**7. Admin page**, Events Calendar → Sheet sync (administrators only, nonce on every action):
- **Check now**: fetches the feed and lists what would be added, changed (old value → new value), removed, possible doubles and skipped rows. Changes nothing.
- **Apply these changes**: appears under a check. It reads the feed again and applies only if the result is still the same list; otherwise it shows the new list.
- **Check a file instead**: upload a CSV in the feed's format and get the same check and apply. This is how you test locally, and it is the stopgap until the feed address exists.
- **Last runs**: the last 20 runs (when, nightly or by whom, added / changed / removed, or why it refused). A notice on the Events screens when the last nightly run refused or held removals.

**8. Nightly run.** A daily WordPress scheduled event, `hs_events_feed_sync_nightly`, at 04:00 Bangkok time, only while "Nightly sync" is on and a feed address is set. Live runs scheduled events from a server timer (`DISABLE_WP_CRON`), the same way the ECA sheet feed is refreshed, so it never runs inside a visitor's page load.

**9. After a run that changed something**: clear WP Super Cache (`wp_cache_clear_cache()` when it exists). The site search index already rebuilds itself when event posts change. Cloudflare: see the question for Nick below.

**Code shape.** Reading the CSV and working out the list of changes are plain functions with no WordPress calls, so they can be tested on their own. New names all start `hs_efs_`. New stored data: options `hs_events_feed_settings` and `hs_events_feed_log`, post meta `_hs_feed_event_id`.

### New file `work/events-feed-sync/tests/run.php`
Tests for the two plain functions, run with Local's PHP.

## Risks & rollback
- **Dates lost through a bad feed.** Covered by the safety checks, the Bin, and the removal cap. Worst case, restore from the Bin.
- **Doubles.** Only the two School Holidays posts until 1 Jan, listed by the check. Hand-made events with the same title as a sheet event would also be listed, not changed.
- **Hand edits overwritten.** Title, dates, times and campus follow the sheet. This is intended and is stated on the admin page.
- **Stale pages.** Pages holding the sidebar are cached by WP Super Cache and Cloudflare APO. If Cloudflare is not purged after a run, parents see yesterday's list for a while.
- **First run on live creates about 325 posts.** One run, a few seconds. Events must be exported first (WordPress → Tools → Export → Events Calendar), because event posts are in the database and in no repo.
- **Rollback.** Switch "Nightly sync" off, or deactivate the snippet: nothing else depends on it. Posts it made can be found by the meta `_hs_feed_event_id` (the admin page shows the count and links to a filtered list) and binned in bulk.

## Testing strategy
### Automated (Gate 4)
- `tools/hs lint`.
- `work/events-feed-sync/tests/run.php`: heading row check; bad rows; duplicate ids; add / change / remove / restore; past events ignored; unmanaged posts untouched; empty feed values keep WordPress values; the 80% and removal-cap refusals; the sample file parses to 570 rows.
- On `http://headstart.local`: home page and both campus pages answer 200 with the snippet loaded; the admin page answers 200 for an admin and refuses a logged-out request; a check from the sample file reports 325 to add, 0 to change, 0 to remove, and a second apply reports nothing to do.

### UAT checklist for the user (Gate 5)
On `http://headstart.local`, logged in as an admin:
- [ ] Events Calendar → Sheet sync opens.
- [ ] Choose `website-feed-sample.csv`, press Check. It lists 325 events to add, none to change or remove, and the two School Holidays posts as possible doubles. Nothing has changed in All Events.
- [ ] Press Apply. It reports 325 added.
- [ ] A Chaofah page and a Cherngtalay page with the Important Dates sidebar show next term's dates, with `both` events on each.
- [ ] Press Check again with the same file: nothing to do.
- [ ] Edit a copy of the file: change one title, change one date, delete one row. Check lists exactly one change each, and Apply does them; the deleted one is in the Bin.
- [ ] Upload a file cut down to 100 rows: the check refuses and changes nothing.
- [ ] Tick Featured on one synced event, apply again: the tick stays.

## Deployment notes for the dev (Gate 7)
- New snippet "Events-Calendar--Feed-Sync", scope global, priority 10, as `wp/origin/snippets/new-Events-Calendar--Feed-Sync.php` in a pull request on `firedev/headstart-wp`. No other snippet changes. Snippet 30 (CSV importer) can stay off.
- No permalink flush. No database tables.
- Before the first live run: export the events; paste the feed address into Sheet sync; press Check now and read the list; Apply; then tick Nightly sync.
- After the first run: purge WP Super Cache and Cloudflare APO, check both campus sidebars.
- Questions for Nick: does the Cloudflare plugin purge the pages that hold the sidebar when an `events` post changes, or should the sync ask for a purge itself? Is 04:00 Bangkok a good time on the server?

## Workflow notes (need your word, Jeremy)
1. **Gate 6 mismatch.** `CLAUDE.md` here still says a task ships as a zip pack built by `tools/hs handover`. You and Nick have since agreed on pull requests to his repo. I will not build a pack to send. My suggestion: still run `tools/hs handover` and `tools/hs finish` so this repo's records and `main` stay right, with DEV-NOTES pointing at the pull request, and treat updating `CLAUDE.md` and `tools/hs` for the new route as its own task (roadmap item `handover-via-git` already exists).
2. **Gate 1.** The newest export here is 23 Nov. Instead of a new manual export I compared against Nick's mirror: live snippets 28 and 29 (the two events snippets) are identical to the working copies here, and this task edits no existing file. `tools/hs handover` will still refuse on the 28-day-old backup when we get there.
3. **Approval.** This chat runs from the School Calendar folder, so this repo's approval hook does not see your messages. When you approve, I will record it with `tools/hs approve --via "<your words>"`, as the rules allow for sessions without the hook.
