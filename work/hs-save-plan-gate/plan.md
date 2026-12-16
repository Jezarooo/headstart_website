# Plan: hs save: keep task code out of commits until the plan is approved

- Task: `fix/hs-save-plan-gate` · opened 2026-12-16
- Live baseline (Gate 1): `Site-Scripts/live-site-backups-2026-11-23` (not needed: this task changes workflow tools only and ships nothing to live)
- Roadmap: `hs-save-plan-gate`

> Approval locks this file. Any edit after approval blocks code commits until the user approves again.

## In plain English
The approval gate is meant to stop code being committed while a plan waits for your approval. On 16 Dec it didn't: an ECA planner commit labelled as a plan change also carried app and plugin code. After this fix, a plan save commits only the plan and notes, lists the code it left waiting, and any other save is refused until you approve. Nothing on the website changes.

## Problem / goal
On 16 Dec, on `feat/eca-planner`, with the plan changed since its approval, `tools/hs save -m "plan(eca-planner): …"` committed `work/eca-planner/app/src/v5.css`, the plugin PHP/CSS/JS and the readme (commit `5de987c8`). The commit hook only counts `Site-Scripts/php|js|css/` and our mu-plugins as code (`HS_CODE_RE` in `tools/lib.sh`). Code a task builds under `work/<slug>/` (the ECA app and plugin) and the workflow tools in `tools/` were never checked, so `hs save`, which stages everything, let them through. The `plan(...)` label played no part. Goal: while a plan is unapproved (never approved, or changed since approval), code can't be committed, and the message names the files. Existing history stays as it is.

## Proposed changes
- `tools/lib.sh`: new `HS_GATED_RE`, the files held back until approval: live code (as now), `tools/`, and code files under `work/<slug>/` (`.php .js .mjs .cjs .jsx .ts .tsx .css .scss .html .py .sh .json`). Plans, notes, text and images are not held back. `HS_CODE_RE` stays as it is, because lint, drift and handover use it to mean "code that goes to live".
- `tools/git-hooks/pre-commit`, check 3: uses `HS_GATED_RE` and lists the code files it blocks. This is the backstop for any commit, with or without `hs`.
- `tools/hs` `save`: on a task branch whose plan isn't approved:
  - a `plan(...)` save commits everything except held-back files, then lists what it left uncommitted (the files stay in the working folder, untouched);
  - any other save stops and names the files, and says to commit the plan on its own and ask for approval.
  - Once approved, `save` works exactly as before.
- `tools/tests/hs-tests.sh`: new section "Unapproved plan: code stays out", 16 checks covering never-approved and changed-since-approval plans, `tools/`, the hook used directly, and code committing once approved. The test setup also copies `tools/git-hooks/` from the working copy; before, it used the committed hooks, so hook changes were never tested.

## Risks & rollback
- Pre-approval commits that used to include `.json`/`.ts`/etc. under `work/<slug>/` (for example scaffolding an app before approval, as the ECA task did) are now held until approval. That is the intent. Images, `.md`, `.txt` and `.gitignore` still commit.
- The Stop hook warns about uncommitted work while code waits for approval; Claude explains why, as the hook asks.
- Workflow tasks can't commit `tools/` changes before approval either, which matches the gates.
- Rollback: revert the merge commit of this task on `main` (`git revert -m 1 <merge>`), through a new fix task.

## Testing strategy
### Automated (Gate 4)
- `bash tools/tests/hs-tests.sh` (throwaway clone). Expect all 16 new checks to pass. 6 checks already fail on `main` before this change ("the short-links snippet matches our copy" + 5 handover checks: the short-links working copy no longer matches the 5 Nov backup the tests read). They are out of scope here and listed as a follow-up.
- `bash -n` on `tools/hs`, `tools/lib.sh`, `tools/git-hooks/pre-commit`. No PHP/JS changes; no endpoints to check.

### UAT checklist for the user (Gate 5)
None — no website change. The test section above shows the behaviour; Jeremy confirms after reading the test results.

## Deployment notes for the dev (Gate 7)
Nothing for Nick. Local-only: `tools/hs handover --local-only "workflow tooling only"`, then `tools/hs finish` and push `main`.
