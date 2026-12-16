# Connecting the planner to the live ECA Google Sheet

Status: proposal, 24 Nov 2026. Not built yet. `plan.md` needs updating to match this before approval.

## What we're connecting

- **Source of truth:** the ECA master Google Sheet ("ECA Proposal HOF"). Heads of Faculty and the ECA team edit it all term.
- **The two tabs that matter:** `ChaofahCity ECAs (ALL)` and `Cherngtalay ECAs (ALL)`. Department tabs (HSC_Sport, HSN_Dance…) feed into them.
- **Descriptions:** the hidden `WebsiteDesciptions` tab (empty today) will hold the card blurbs, joined by **Unique Code**.

## The problem with reading the master sheet directly

The master sheet mixes public and internal data in the same rows:

| Public (parents need it) | Internal (must never be published) |
|---|---|
| Programme, day, time, location, group size, year groups, fees, sessions, provider, description | Person responsible, assistants, accounting code, hours per week, paid hours, notes, Duty rows, Rainy-day backups, staff leadership meetings, ECA Monitoring |

Google's "publish to web" and CSV links share **whole tabs**. If we published the master tabs, all the internal columns would be public too. So the website should never read the master tabs directly.

## Recommended: a "Website feed" tab, published as CSV

1. **Add a `Website feed` tab** to the master sheet (or a separate small spreadsheet that pulls from it with `IMPORTRANGE`).
   - It uses one `QUERY` per campus to copy **only the public columns** and **only rows that should be live** (see "Publish rule" below).
   - It has **one clean header row**. The master tabs have different header wording per campus and repeat "no. wks / Fees per sess / Admin Fee" once per term, so reading them reliably means relying on column positions.
2. **Add a `Website settings` tab:** for each campus, the number of free HeadStart ECAs and the extra-ECA fee for each term. These are not in the master sheet as data today; they only appear as banner text ("*3 sessions are offered FREE").
3. **Publish only those two tabs:** File → Share → Publish to web → choose the tab → CSV. The master tabs stay private.
4. **On the website,** the WordPress endpoint from the plan (`/wp-json/hs/v1/eca-sheets`) does the following:
   - fetches the two CSVs on the server;
   - checks the header row is exactly as expected (if a column moved, it keeps serving the last good copy and logs a warning);
   - caches for 10 minutes, with a last-good fallback;
   - returns the data to the planner.

   The planner's converter (now `scripts/hof_to_json.py`, to be ported to TypeScript) turns rows into activities.

**Why this route:** no passwords or keys on the website, staff keep working in the sheet they already use, and the only public data is data that's already meant for parents.

### Alternative if nothing may be published: Google Sheets API with a service account

- A Google Cloud service account gets **view-only** access to the master sheet.
- Its key is stored in `wp-config.php` on live, never in the repo.
- The endpoint reads the two tabs through the Sheets API, filters out internal columns and rows on the server, and returns only public data.

This is more secure, but it needs a Google Cloud project, key handling and rotation, and Nick to install the key. It's worth it only if the school won't publish any CSV.

## Suggested `Website feed` columns

| Column | From master | Notes |
|---|---|---|
| Campus | tab | `chaofah` / `cherngtalay` |
| Unique Code | A | Join key for descriptions and saved plans. Must never change for an activity. |
| Programme | D | Shown tidied ("AI Coding Lab_Primary A1" → "AI Coding Lab Primary A1"); the original shows as "Listed as" for Engage. |
| Section | section header row | e.g. "HeadStart ECAs: Primary Clubs". Needs a helper column in the master, because QUERY can't see header rows. |
| Type | Q | Drives included vs fee-paid vs academy vs school-assigned. |
| Engage status | E | Only used for the publish rule; not shown to parents. |
| Day of the Week, Time | L, N | |
| Location, Min–Max | O, P | |
| Years | AH–AW ticks | Better as one text column, e.g. `Y2,Y3,Y4,Y5,Y6`. See the data-quality note below. |
| T1 sessions, fee per session, admin fee, total | S–V | |
| T2&3 sessions, fee per session, admin fee, total | Y–AB | |
| Provider | new column | For outside providers, e.g. "Dome Tennis". Currently only inferable from "… with X" text. |
| Category | new column | Sport / Music, dance & drama / Art & making / STEM / Languages / Clubs & play / Academic support. The mockup guesses this from titles. |
| Description | `WebsiteDesciptions` | 2–3 sentences, about 300 characters. |
| Teacher / coach | K "Joined" | **Decided 11 Dec 2026 (Jeremy): not shown for now.** Leave it out of the feed. |

## Publish rule (decided 11 Dec 2026)

**Decision (Jeremy, 11 Dec 2026):** parents see every activity except Draft, Cancelled and Remove ECA. Teacher names are not shown for now. The demo snapshot already follows this (`scripts/hof_to_json.py` drops Cancelled/Remove ECA, `scripts/public_snapshot.py` drops Draft and staff names).

The Engage Status values in the sheet today are: Draft (244), Ready for approval (381), Change made (22), New ECA (21), Active in Engage (5), Cancelled, Remove ECA.

Suggested rule:
- **show** Ready for approval, Change made, New ECA and Active in Engage;
- **hide** Draft, Cancelled and Remove ECA.

If parents should only see what they can actually book, show **Active in Engage** only, but today that's just 5 rows.

## Data quality: fix in the sheet before going live

`scripts/hof_to_json.py` prints a "needs attention" list and writes `data/generated/needs-attention.csv` (79 rows on 24 Nov 2026):

- **Year-group ticks that disagree with the title,** e.g. "Swim for Fitness: Years 7 to 13" ticked for Years 2–6, and AI Coding Lab Primary and Secondary groups with their ticks swapped. The mockup trusts the title for now. The live site should use the ticks once they're fixed, so staff control eligibility directly.
- **No year groups ticked** (e.g. Free Flow Fun, Thai Language for Foreign Students).
- **No day or time** (Private Instrument Lessons, some Swim Academy groups).

Running the converter (or, later, the endpoint's health check) after each round of sheet edits catches these before parents see them.

## Things the sheet doesn't hold yet

- Free allowance and extra-ECA fee per campus and term (proposed `Website settings` tab).
- Category and Provider columns.
- Descriptions (`WebsiteDesciptions` tab, empty).
- Term dates and booking windows. These belong in a Divi text block on the page, not in the app.
