# ECA feed: Apps Script

`EcaFeed.gs` is the source of truth. The copy in Google is pasted from here.

The sheet already has its own Apps Script project ("Sync", with `Sheetname.gs` for the `GET_SHEET_NAMES` formula). `EcaFeed.gs` is added as a separate file in that project; the team's files and the manifest are left alone.

## What it does
A small program inside the ECA master sheet. Deployed as a **web app**, it has its own web address that returns
the ECA list as JSON, with only the columns parents see (no staff, accounting codes, hours or Engage status;
cancelled rows left out). WordPress fetches that address on the server, caches it for 10 minutes and keeps
the last good copy.

## Where it runs
| | Sheet | Runs as | Web app address |
|---|---|---|---|
| Test (now) | "ECA Proposal HOF (website test copy, 15 Dec) - DELETE AFTER TESTING", Jeremy's personal Drive | jez.linay (personal) | see below |
| Live | the master "🌿 ECA Proposal HOF" (project "Sync", file `EcaFeed.gs`) | communications.north@headstartphuket.com | see below |

Live web app address (deployed 16 Dec 2026, version 1, "ECA website feed v1 (live sheet, 16 Dec 2026)", access Anyone):
`https://script.google.com/macros/s/AKfycbxV_KSJ3sL64ym4Lwz5AuwNsL14GWQZLcAvgjvqimG1A0K5NJWI-avckiTS63CWPjMTqQ/exec`

On 16 Dec it returned 473 Chaofah and 388 Cherngtalay rows, the same as the test copy, to a request with no Google sign-in. headstart.local reads this address. The school's Google admin allows "Anyone" web apps.

Test web app address (deployed 15 Dec 2026, "ECA website feed v1 (test copy, 15 Dec)"):
`https://script.google.com/macros/s/AKfycbxtDNTjvuNracqubUQPTIz8Wz2EKcONiGvRY3VlRi8NIQBcbfXoc6GxF2cs2XHdJGr_/exec`

It returns the same public columns parents see on the site, nothing more. Google takes about 15 seconds to answer, which is why WordPress serves its last good copy and refreshes in the background.

## Set up or update
1. Open the sheet → **Extensions → Apps Script**.
2. Add a script file named `EcaFeed` (Files → + → Script) and paste this folder's `EcaFeed.gs` into it. Don't change the other files.
3. Run `testFeed` once from the editor. Google asks to "allow this script to see the spreadsheet": that's the account owner's click.
4. Save (the disk icon) and check the top bar says "Saved to Drive".
5. **Deploy → New deployment → Web app**, Execute as **Me**, Who has access **Anyone**. Copy the address ending `/exec`.
6. Paste it into WordPress: **Settings → ECA Catalog Browser**.

To change the code later: paste the new version, then **Deploy → Manage deployments → edit (pencil) → Version: New version → Deploy**.
That keeps the same web address, so WordPress needs no change.
