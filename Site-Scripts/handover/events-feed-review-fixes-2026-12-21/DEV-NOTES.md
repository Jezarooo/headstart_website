# Events sync: fixes from Nick's review of the pull request — dev notes

Package `events-feed-review-fixes-2026-12-21.zip` · 2026-12-21 · branch `fix/events-feed-review-fixes`

## Problem
**This reaches you in pull request `firedev/headstart-wp#47`, not as this zip. The package is the site repo's record.**

Fixes for findings 1 to 4 of the agent review of 2f37566:
1. A feed row skipped as invalid never reached `$rows`, so `hs_efs_plan()` took its post for one that had left the feed and binned it.
2. The first Apply (about 328 inserts) ran in one wp-admin request; prod php-fpm stops requests at 60 s.
3. A synced post binned by hand was restored on the next run.
4. `init` ran `hs_efs_settings()` (option not autoloaded) on every request, front end included.

## Change
1. `hs_efs_parse_csv()` returns `skipped_ids` (event_id => true). `hs_efs_plan()` takes it as a 4th argument and puts those posts in `kept`, never in `remove`. The check lists them; a nightly run that skipped a row says so in the log and the email.
2. `hs_efs_apply( $plan, $with_removals, $limit )`: with a limit it stops after that many events or 20 s and returns `left`. The admin Apply passes `hs_efs_batch_size()` (50), then re-checks and shows the rest with the button again. The nightly run passes no limit.
3. New post meta `_hs_feed_binned`, set when the sync bins a post and cleared on `untrashed_post`. `hs_efs_plan()` restores only binned posts that carry it; the others go to `hand_binned` and are listed, not touched.
4. `hs_efs_schedule()` hangs on `admin_init`, and is called after a switch or settings save. Nothing of the snippet reads an option on a front-end request.
- Unit tests: 50 (8 new) in `work/events-feed-sync/tests/run.php`.
- Unchanged: the On/Off switch, the built-in address, the 80% and removal-cap checks.

## Files
| File in package | Change | Goes on live as | Previous version |
|---|---|---|---|
| files/php/events-calendar-feed-sync.code-snippets.php | modified | `Code Snippets: events-calendar-feed-sync` | — no copy in Site-Scripts/live-site-backups-2026-11-23: check live before replacing |

## Watch out for
- This file is the whole new snippet and supersedes the copies in the three earlier packages of 21 Dec.
- First run on live: turn sync on, Check now, then Apply about 7 times (50 at a time) until nothing is left.
- Purge WP Super Cache and Cloudflare APO after deploying if URLs, redirects or page output changed.
- Cloudflare challenges plain `curl` (403); send a browser user agent when checking.

## Quick check after deploy (optional)
wp-admin → Events Calendar → Sheet sync → Check now: the Apply button reads "Apply the next 50" with "328 to do, 50 at a time: about 7 presses".

## Previous version
`rollback/` holds the live files as they were before this change, if you need to revert. Files marked *new* have no previous version: deactivate them instead.

## Live drift accepted
The only file changed is events-calendar-feed-sync, made today and not on live yet (not in the 23 Nov backup), so there is no live version to drift from. It goes to Nick in pull request firedev/headstart-wp#47.
