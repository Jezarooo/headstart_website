# Events sync: built-in feed address as the default — dev notes

Package `events-feed-default-address-2026-12-21.zip` · 2026-12-21 · branch `feat/events-feed-default-address`

## Problem
**This reaches you in the same pull request on `firedev/headstart-wp` as the new snippet "Events-Calendar--Feed-Sync" (package `events-feed-sync-2026-12-21`). The zip is not being sent; this package is the site repo's record.**

In the first version the feed address was empty until an admin pasted it into Events Calendar → Sheet sync. Jeremy asked for the address to be built in, with the box still able to override it.

## Change
- `hs_efs_default_url()` returns the published CSV address of the sheet's "Website feed" tab (tab gid 588651466, published to the web on 21 Dec 2026, that tab only).
- `hs_efs_feed_url()` returns the address saved in Settings when there is one, otherwise the built-in one. The nightly run, its scheduling and "Check now" use it.
- Sheet sync page: the Feed address box holds only an override. The page shows the built-in address and says which one is in use.
- Unchanged: Nightly sync is still off by default, so activating the snippet still does nothing by itself. Safety checks, matching, add / change / Bin are untouched.

## Files
| File in package | Change | Goes on live as | Previous version |
|---|---|---|---|
| files/php/events-calendar-feed-sync.code-snippets.php | modified | `Code Snippets: events-calendar-feed-sync` | — no copy in Site-Scripts/live-site-backups-2026-11-23: check live before replacing |

## Watch out for
- This file is the whole new snippet, not a replacement of anything on live: it supersedes the copy in package `events-feed-sync-2026-12-21`.
- Nothing to paste after deploy. First run is unchanged: Sheet sync → Check now, read the list, Apply, then tick Nightly sync.
- The server must be able to reach `docs.google.com` over https (the address redirects once to `googleusercontent.com`).
- If the sheet is ever re-published under a new address the sync refuses and changes nothing; paste the new address into the box.
- Purge WP Super Cache and Cloudflare APO after deploying if URLs, redirects or page output changed.
- Cloudflare challenges plain `curl` (403); send a browser user agent when checking.

## Quick check after deploy (optional)
wp-admin → Events Calendar → Sheet sync says "In use now: the built-in address". Check now lists about 328 events to add on the first run and changes nothing.

## Previous version
`rollback/` holds the live files as they were before this change, if you need to revert. Files marked *new* have no previous version: deactivate them instead.

## Live drift accepted
The only file changed is events-calendar-feed-sync, made today in task events-feed-sync and not on live yet (it is not in the 23 Nov backup or in Nick's mirror at a09a319), so there is no live version to drift from. Both tasks go to Nick as one pull request on firedev/headstart-wp.
