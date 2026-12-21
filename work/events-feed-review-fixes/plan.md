# Plan: Events sync: fixes from Nick's review of the pull request

- Task: `fix/events-feed-review-fixes` · opened 2026-12-21
- Live baseline (Gate 1): `Site-Scripts/live-site-backups-2026-11-23` (28 days old). The only file touched is the sync snippet made today, which is not on live yet.
- Roadmap: item `events-feed-sync` (same item: fixes before it ships)

> Approval locks this file. Any edit after approval blocks code commits until the user approves again.

## In plain English
Nick's review agent read the pull request and found four things in the code worth fixing before it goes live. The serious one: a typo in one row of the feed could send that event to the Bin. The others: the first big load might be cut off on the live server, an event binned by hand comes back by itself, and the snippet costs a little on every page view. This task fixes all four. What you will notice: the first load is done in a few presses of Apply, and an event you bin by hand stays binned.

## Problem / goal
Agent review of `firedev/headstart-wp#47` (21 Dec, commit 2f37566), verdict "changes needed":

1. **A skipped row bins its event.** A feed row that fails a check (bad date, bad time, bad campus) is skipped. The planner then sees its event as gone from the feed and moves the post to the Bin. Up to 5 bad rows are tolerated, so a nightly run would do this without telling anyone. Confirmed in the code.
2. **The first Apply is one long request.** About 328 posts are created in one go. The live server stops a request at 60 seconds, and each save runs other plugins' hooks. It took 10 seconds locally, which says little about live.
3. **Binning by hand does not stick.** A synced event that staff move to the Bin, while it is still on the sheet, is restored by the next run.
4. **One extra database query per page view.** The scheduling check runs on every request, front end included, and reads an option that is not autoloaded.

The review's fifth point (the feed address is in the repo) needs no code: the feed holds only rows ticked Parents and Confirmed, and the box on the page can replace the address. That goes in the reply on the pull request.

## Proposed changes

### `Site-Scripts/php/events-calendar-feed-sync.code-snippets.php`
1. **Skipped rows keep their events.** The feed reader records the `event_id` of every skipped row. The planner never bins an event whose row was skipped. The check lists them under "Rows with a problem: left as they are" with the line number and the reason, so they can be fixed on the sheet. A nightly run that skipped any row emails the address in Settings, if there is one.
2. **Apply works in batches.** One press of Apply writes at most 50 events and stops early if it has run for 20 seconds. The page then shows the fresh list and says how many are left, with the button reading "Apply the next 50". The first load of about 328 takes 7 presses. The nightly run is not batched: it is not a browser request and has no 60-second limit.
3. **A hand-binned event stays binned.** When the sync bins an event it marks the post (new meta `_hs_feed_binned`). It only restores posts carrying that mark. A synced event binned by hand is left in the Bin and listed under "In the Bin by hand: left alone". To bring one back, restore it from the Bin in WordPress; the next run brings it up to date.
4. **No cost on page views.** The scheduling check moves from every request to wp-admin requests only, plus the moment the switch or the settings are saved. The nightly hook itself stays registered everywhere, as it must.

### `work/events-feed-sync/tests/run.php`
New unit tests: a skipped row's event is not binned; a hand-binned post still in the feed is not restored; a post binned by the sync is restored when its row returns.

### Pull request `firedev/headstart-wp#47`
The snippet file is updated, and a reply on the pull request answers each finding.

## Risks & rollback
- **Batches change the first run.** Seven presses, not one. If someone stops halfway the site holds part of the calendar until the next press or the next nightly run, which finishes the job.
- **A hand-binned event stays hidden** even if the sheet still lists it. That is the point, but someone could bin one by mistake and not notice. The check lists them every time.
- **Events already binned by the sync before this change** (local copy only; nothing is on live) carry no mark, so they would count as binned by hand.
- **Rollback:** turn the switch off; or go back to the previous version of the snippet.

## Testing strategy
### Automated (Gate 4)
- `tools/hs lint`; unit tests pass, including the new ones.
- On `http://headstart.local`: a feed file with one bad row for an existing event leaves that event alone and lists the row; a first load from empty completes in batches of 50 with the right count left each time; a hand-binned event stays binned across a check, an Apply and a nightly run; an event binned by the sync comes back when its row returns; a front-end page load runs no query for `hs_events_feed_settings`.

### UAT checklist for the user (Gate 5)
On `http://headstart.local`, Events Calendar → Sheet sync, with sync on:
- [ ] Bin one synced event by hand in All Events. Check now: it is listed under "In the Bin by hand: left alone" and is not restored.
- [ ] Restore it from the Bin. Check now: nothing to do (or it is brought up to date).
- [ ] The page still reads clearly: the switch at the top, Check, Settings, Last runs.

(The batch and bad-row cases need a prepared feed file, so I test those and show you the results.)

## Deployment notes for the dev (Gate 7)
- Same pull request (`firedev/headstart-wp#47`). New post meta `_hs_feed_binned`; no new options.
- First run on live: turn sync on, Check now, then Apply about 7 times until it says nothing is left.
- No permalink flush. Purge caches after the first run.
