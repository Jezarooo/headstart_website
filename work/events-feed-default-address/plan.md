# Plan: Events sync: built-in feed address as the default

- Task: `feat/events-feed-default-address` · opened 2026-12-21
- Live baseline (Gate 1): `Site-Scripts/live-site-backups-2026-11-23` (28 days old). The only file touched is the sync snippet made today, which is not on live yet.
- Roadmap: item `events-feed-sync` (same item: this is a follow-up before it ships)

> Approval locks this file. Any edit after approval blocks code commits until the user approves again.

## In plain English
The sync snippet will carry the sheet's feed address inside it, so nobody has to paste it on the live site. The "Feed address" box on the Sheet sync page stays: leave it empty to use the built-in address, or type another address to override it. Nothing else changes: the nightly run is still off until someone ticks it, and the first run is still Check now, read the list, Apply.

## Problem / goal
Today the feed address is empty until an admin pastes it into Events Calendar → Sheet sync. Jeremy asked (21 Dec) for the address to be built in as the default, with the box still able to override it.

The address has to be the sheet's "Website feed" tab published to the web as CSV. That tab is not on the live sheet yet and the address does not exist yet, so the build waits for it.

## Proposed changes

### `Site-Scripts/php/events-calendar-feed-sync.code-snippets.php`
- New function `hs_efs_default_url()` returning the published CSV address of the Website feed tab, written once near the top of the file.
- New function `hs_efs_feed_url()`: the address saved in Settings when there is one, otherwise the built-in one. The nightly run, its scheduling and "Check now" use this instead of reading the setting directly.
- Sheet sync page: the Feed address box shows only an override. Under it: "Leave empty to use the built-in address" with the built-in address shown, and which one is in use. "Check now" is enabled whenever either address exists.
- Unchanged: Nightly sync is off by default; the safety checks; everything about matching, adding, changing and the Bin.

### `work/events-feed-sync/tests/run.php`
No change: the plain functions it tests do not change.

## Risks & rollback
- **The address is in the code.** Anyone with the published address can read the feed. It only holds what parents are meant to see, and both repos are private.
- **If the sheet is ever re-published under a new address**, the built-in one stops working. The sync then refuses and changes nothing; paste the new address into the box, or change the code.
- **Local copies of the site** will also read the real feed when someone presses Check now there. Reading only.
- **Rollback:** type an address into the box to override, or go back to the previous version of the snippet.

## Testing strategy
### Automated (Gate 4)
- `tools/hs lint`; `work/events-feed-sync/tests/run.php` still passes (42).
- On `http://headstart.local`, with the saved address cleared: Check now reads the built-in address and lists the changes; with an override saved, Check now reads the override; clearing the override goes back to the built-in one. Home page answers 200.

### UAT checklist for the user (Gate 5)
On `http://headstart.local`, Events Calendar → Sheet sync:
- [ ] The Feed address box is empty and the page says the built-in address is in use.
- [ ] Check now works without typing anything and lists events from the live sheet.
- [ ] Save another address in the box: the page says the override is in use. Clear it: back to built-in.

## Deployment notes for the dev (Gate 7)
- Goes in the same pull request as the new snippet "Events-Calendar--Feed-Sync" on `firedev/headstart-wp`. Nothing to paste after deploy.
- First run on live is unchanged: Check now, read the list, Apply, then tick Nightly sync.
- No permalink flush. Purge caches after the first run.
