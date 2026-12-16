# ECA planner project

An official ECA planner page on headstartphuket.com. It helps parents find, compare and plan ECAs for each child, then book in Engage. It's based on the HeadStart parent-built ECA Picker (github.com/damuraiz/headstart-dashboard, commit `f3ce509`). The parent approved its use and any changes.

- Branch: `feat/eca-planner` · Roadmap item: `eca-planner`
- Plan: [plan.md](plan.md). **Needs rewriting** around the v4 mockup and the master-sheet integration, then re-approval.
- Integration proposal: [docs/integration.md](docs/integration.md)

## Folder map

| Path | What it is | In git? |
|---|---|---|
| `plan.md` | Gate 2 plan for this task | yes |
| `app/` | The React app: the parent's original code plus our mockup versions (`AppV2/V3/V4.tsx`, `v2/v3/v4.css`, `main-v*.tsx`) | yes (not `node_modules/`) |
| `app/divi/eca-planner-hero.divi.txt` | The Divi 5 hero section (copied from the Primary page, ECA wording) used on the preview page | yes |
| `app/src/data/hof.generated.json` | Mockup data made from the master sheet | **no** (generated) |
| `scripts/hof_to_json.py` | Converts the master sheet `.xlsx` into the mockup data and the "needs attention" report | yes |
| `scripts/xlsx_read.py` | Small stdlib-only `.xlsx` reader used by the converter | yes |
| `data/ECA Proposal HOF.xlsx` | The master ECA sheet (downloaded 24 Nov 2026) | **no**: staff names, accounting codes, paid hours |
| `data/generated/needs-attention.csv` | Rows the ECA team should fix (year groups, missing times) | **no** (generated) |
| `docs/` | Integration notes and decisions | yes |
| `mockups/` | Notes on the mockup versions | yes |

## Mockups (local only)

Built into `app/public/hs-mockups/<version>/` (ignored by git) and shown on local preview pages by the local-only mu-plugin `hs-local-eca-preview.php`. Each page is a Divi 5 page: the hero section, then a full-width row with a Code module holding the planner.

| Version | Page | What it is |
|---|---|---|
| v1 | http://headstart.local/eca-planner-preview/ | The parent's layout, branded, fills the row |
| v2 | http://headstart.local/eca-planner-v2/ | First brand-led redesign |
| v3 | http://headstart.local/eca-planner-v3/ | Numbered steps, question filters, multi-child rows, gold switcher, clash swap, print checklist |
| **v4** | **http://headstart.local/eca-planner-v4/** | **v3 using the master sheet: term switch, campus free allowances, card blurbs, sessions and provider** |
| v5 | http://headstart.local/eca-planner-v5/?phone=1 (or =2, =3) | v4 on desktop; three phone layouts to test at phone width: 1 long list, 2 one day at a time, 3 step by step |

Backups of in-between v3 states sit beside them (`eca-planner-v3a-backup`, `-v3b-backup`, `-v3c-backup`).

## Commands (from `app/`)

```bash
npm run data:hof      # sheet (.xlsx in data/) -> src/data/hof.generated.json + data/generated/needs-attention.csv
npm run mockup:v4     # build the v4 mockup into the local site
npm test              # the parent's test suite
```

After a new sheet download: put it in `data/` as `ECA Proposal HOF.xlsx`, run `npm run data:hof`, then `npm run mockup:v4`, then reload the v4 page.

## Decisions so far

- Hosted on headstartphuket.com (not the parent's subdomain); the page layout is handled in Divi, and the app fills the Divi row.
- Brand: navy and gold, Montserrat and Open Sans, gold left-border headings matching the core pages, navy day bands.
- No language switcher or app footer; credit to the parent goes in Divi text.
- Booking stays in Engage. The planner ends with a printable booking checklist.
- Clashing activities can't be added; the card offers "Swap in" instead. Its hover keeps the label dark (navy on pale gold).
- Cards: layout A expanded, all the same size, clash chip on the top edge, extra space above the category/price row.
- Cut-off blurbs: a "Read the full description ⌄" line under the blurb (option D); the full text opens on hover, focus or tap, with a hand pointer. No dotted underline.
- Phones: the step-by-step layout (Who → Filters → Activities → Your week), one day at a time, compact tap-to-expand cards. "Your week" opens as a pop-up above the site header. Term switch fills the width. Checklist buttons on one row (Back · Print · Open Engage).
- Each child keeps their own filters; the page always shows whose plan you're editing.

## Open questions

- ~~Publish rule by Engage Status~~ Decided 11 Dec: hide Draft, Cancelled and Remove ECA; show the rest.
- ~~Publish teacher names or not~~ Decided 11 Dec: not for now.
- Sheet fixes for the ECA team (11 Dec 2026 list): https://docs.google.com/document/d/1dmJsdn_obdVGCrp9pjTnSYKqfnE1RJLNQGmeLWDDpQA/edit
- Extra-ECA fees per campus and term (not in the sheet; the mockup uses Chaofah T2&3 6,750 and Cherngtalay T1 5,000, others TBC).
- Category and Provider columns, and descriptions in `WebsiteDesciptions`.
- Year-group ticks vs titles: 79 rows to fix (`data/generated/needs-attention.csv`).

## Demo plugin (24 Nov 2026)

Change of approach agreed with Jeremy: ship the planner as a **standalone WordPress plugin** for a demo, with a bundled data snapshot and **no Google Sheets connection** (the Website feed / REST endpoint in `plan.md` is on hold). `plan.md` has not been changed, so the approval still refers to the original plan.

| Path | What it is | In git? |
|---|---|---|
| `Site-Scripts/plugins/headstart-eca-planner/` (repo root) | The plugin, as on live (moved there 16 Dec 2026 from Nick's 0.3.1; the old `plugin/` copy is in `_archive/`) | yes |
| `dist/headstart-eca-planner-0.1.0.zip` | Upload-ready zip | no (build output) |
| `app/src/AppPlugin.tsx` | Production app (v5 with mockup switches and sample text removed) | yes |
| `scripts/public_snapshot.py` | Makes the slim public data: no drafts, staff names or internal columns | yes |

Rebuild: `npm run build:plugin` (from `app/`) writes `assets/` straight into `Site-Scripts/plugins/headstart-eca-planner/`. After refreshing the bundled list (`app/src/data/feed-snapshot.json`), run `python3 -I scripts/filter_snapshot.py app/src/data/feed-snapshot.json` (from this folder) so internal rows stay out. Changed files reach Nick through `tools/hs handover`; no zip.
Local test page: http://headstart.local/eca-planner-plugin/ (plugin activated locally).
