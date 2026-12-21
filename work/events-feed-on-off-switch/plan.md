# Plan: Events sync: one On/Off switch at the top of the Sheet sync page

- Task: `feat/events-feed-on-off-switch` · opened 2026-12-21
- Live baseline (Gate 1): `Site-Scripts/live-site-backups-2026-11-23` (28 days old). The only file touched is the sync snippet made today, which is not on live yet.
- Roadmap: item `events-feed-sync` (same item: a follow-up before it ships)

> Approval locks this file. Any edit after approval blocks code commits until the user approves again.

## In plain English
The Sheet sync page gets one clear On/Off switch at the top. While it is off, nothing touches the site: no nightly run, and Apply is not available. Check now still works, so you can read the list first. Turning it on allows Apply and starts the nightly run at 04:00. Because the switch is on the page, the snippet itself arrives switched on in Code Snippets, so nobody has to flip anything there.

## Problem / goal
Today there are two switches in two places: the Code Snippets toggle for the snippet, and a "Nightly sync" tick box at the bottom of the Sheet sync page. Jeremy asked (21 Dec) for the switch to be built into the tool, at the top of the page.

The page cannot hold the switch that activates the snippet itself (a snippet that is off does not run, so its page does not exist). So the snippet arrives active and its own switch decides whether it may change anything.

## Proposed changes

### `Site-Scripts/php/events-calendar-feed-sync.code-snippets.php`
- A status box at the top of the page: "Sync is OFF" or "Sync is ON", a button to turn it on or off, the next nightly run when on, and the last run.
- The stored setting `nightly` becomes `on` (same option `hs_events_feed_settings`). Off by default.
- While off: the nightly run is not scheduled and does nothing if called; an Apply request is refused on the server; under a check's list the Apply button is replaced by a line saying to turn sync on first. Check now and Check a file still work.
- While on: Apply works, and the nightly run is scheduled for 04:00 Bangkok (scheduled or cleared at the moment the switch is pressed, so the page shows the right next run).
- The "Nightly sync" tick box leaves Settings. Feed address and the email box stay.
- Unchanged: the feed reader, the safety checks, matching, add / change / Bin, the removal limit for nightly runs.

### Pull request `firedev/headstart-wp#47`
- The snippet file is updated with this change and its header goes from `active: 0` to `active: 1`. The description is updated to match.

### `work/events-feed-sync/tests/run.php`
No change: the plain functions it tests do not change.

## Risks & rollback
- **Turning it on starts the nightly run that night**, even if nobody has pressed Apply. The first nightly run would then add the events itself (about 328). Adds are safe; the removal limit still applies.
- **The snippet is active from deploy.** While the switch is off it only adds the admin page and a cheap check on each request that no nightly run is scheduled.
- **Rollback:** turn the switch off; or deactivate the snippet in Code Snippets.

## Testing strategy
### Automated (Gate 4)
- `tools/hs lint`; `work/events-feed-sync/tests/run.php` still passes (42).
- On `http://headstart.local`: with the switch off, no nightly run is scheduled, a nightly call does nothing, and a forged Apply request is refused and changes nothing. With it on, a nightly run is scheduled for 04:00 Bangkok and Apply works. Turning it off clears the schedule. Home page answers 200.

### UAT checklist for the user (Gate 5)
On `http://headstart.local`, Events Calendar → Sheet sync:
- [ ] The top of the page says "Sync is OFF" with a button to turn it on.
- [ ] While off, Check now lists the changes and there is no Apply button.
- [ ] Turn it on: the page says "Sync is ON" and shows the next nightly run.
- [ ] Turn it off again: the page says OFF and "Not scheduled".

## Deployment notes for the dev (Gate 7)
- Same pull request as the new snippet (`firedev/headstart-wp#47`). The snippet goes on active.
- Nothing to flip in Code Snippets. First run: Sheet sync → Check now, read the list, turn sync on, Check now, Apply.
- No permalink flush. Purge caches after the first run.
