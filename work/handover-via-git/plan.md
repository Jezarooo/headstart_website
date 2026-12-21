# Plan: Workflow: work reaches Nick as a pull request, not a zip

- Task: `feat/handover-via-git` · opened 2026-12-21
- Live baseline (Gate 1): `Site-Scripts/live-site-backups-2026-11-23` (28 days old). Not needed: this task changes the workflow only, nothing that runs on the live site.
- Roadmap: item `handover-via-git`

> Approval locks this file. Any edit after approval blocks code commits until the user approves again.

## In plain English
This repo's rules still say finished work is zipped and sent to Nick. Since 21 Dec it goes to him as a pull request on his repo, so the zip is built and never sent, and the pull request is opened by hand outside the tool. This task brings the rules and the `tools/hs` commands into line: no zip, the handover notes are written in the shape Nick's pull request description needs, and the pull request link is recorded against the task. Nothing on the live site changes.

## Problem / goal
On 21 Dec four tasks went to Nick as `firedev/headstart-wp#47`. Each one still built a zip (`tools/hs handover`), and `tools/hs finish` still printed "Send to the dev: …zip". The pull request itself, and which tasks it carries, is recorded nowhere in this repo. `CLAUDE.md` Gate 6 describes the old route, so the next session would follow it.

Nick's repo already defines his side (`CONTRIBUTING.md`): branch from `master`, edit the mirror under `wp/origin/`, a new snippet goes in as `wp/origin/snippets/new-<Name>.php`, open a pull request with What changes / Pages to check / Anything to do in wp-admin, his checks and agent review run, he merges, an agent deploys.

**Scope chosen: the rules and the records, not full automation.** The tool will not write into Nick's repo by itself. An agent still copies the files across and opens the pull request, following steps written into `CLAUDE.md`, and only on Jeremy's go. Having the tool do that copying, and using Nick's `wp/origin/` mirror as the live baseline in place of manual exports, is a bigger change with its own risks; it is left as a follow-up roadmap item.

## Proposed changes

### `tools/hs`
- **`handover`**: builds the package folder as now (`files/`, `rollback/`, notes) but **no zip**. The second run checks the notes have no `TODO:` left, records the handover and commits. Wording changes from "packaged" to "ready for a pull request".
- **`finish`**: no longer looks for a zip. After merging it says the next step is the pull request, not "send to the dev".
- **New `pr <slug> <url>`** (on `main`): records the pull request link in `work/<slug>/HANDOVER` and commits it. Several tasks can record the same link. Refuses a link that is not a pull request on `firedev/headstart-wp`, and a slug with no handover.
- **`status`**: the "sent to the dev but not confirmed live" line becomes "with Nick, not confirmed live", and lists each task with its pull request, or "no pull request yet".
- **`deployed`**: writes the pull request link into the `DEPLOY-LOG.md` row when one is recorded.
- Help text updated.

### `tools/templates/DEV-NOTES.md` and `tools/lib.sh`
- The notes take the shape of Nick's pull request description: **What changes**, **Pages to check**, **Anything to do in wp-admin**, then **Files** and **Notes for the reviewer**. The agent pastes them into the pull request.
- The Files table gains a column, "In Nick's repo": `wp/origin/snippets/new-<Name>.php` for a new snippet, `wp/origin/snippets/NNN-<Name>.php` for an existing one, `wp/origin/hs-head/…` for JS, `wp/origin/custom-css-js/…` for CSS, `wp/wp-content/plugins/<name>/…` for our plugins.
- The zip line and the "send the zip" wording go.

### `CLAUDE.md`
- **Gate 6** rewritten: handover notes, `finish`, then the pull request. Steps for the pull request: only on Jeremy's go; work in a separate checkout of Nick's repo, never inside this one; branch from fresh `master`; copy each file to the path in the Files table (a snippet keeps Nick's header, with `new` for a new one, and no closing `?>`); run his `bin/check-pr`; open the pull request with the notes as its description; record it with `tools/hs pr`. Review comments that need code changes are a new fix task here, pushed to the same pull request.
- **Gate 7**: "merged is not live": wait for the "live" comment on the pull request, then `tools/hs deployed`.
- **Never** list gains: never push to Nick's `master`, never merge his pull request, never open or update a pull request there without Jeremy's go.
- The paths table, the chat-name row for shipping, and the roadmap wording are brought into line.

### `tools/tests/hs-tests.sh`
- Handover tests no longer expect a zip. New tests: `finish` works without a zip; `pr` records a link, takes two tasks on one link, refuses a bad link and an unknown slug; `status` shows the link; `deployed` logs it.

## Risks & rollback
- **Earlier zips are not affected, but their route is undecided.** About ten older tasks sit at "Ready for dev" as zips (the Articles to Posts packs, the combined pack). This task does not move them; whether they go to Nick as zips or as pull requests is a separate decision.
- **Six handover tests already fail on `main`** (their test data against the newest backup; noted on the roadmap since 27 Nov). I will say which failures are those and which, if any, are new. Fixing the old six is not part of this task.
- **Agents in other chats read `CLAUDE.md` at the start**, so a chat already open keeps the old rules until it restarts.
- **Rollback:** revert the merge commit; the old zip flow comes back.

## Testing strategy
### Automated (Gate 4)
- `tools/tests/hs-tests.sh` in its throwaway clone: all new tests pass, and no test that passes on `main` today fails.
- `bash -n tools/hs tools/lib.sh`.
- A dry run in a throwaway clone: start a task, approve, save a change, UAT, `handover` twice (no zip appears), `finish`, `pr <slug> <link>`, `status`, `deployed`.
- Today's four tasks get their link recorded: `tools/hs pr` for `events-feed-sync`, `events-feed-default-address`, `events-feed-on-off-switch` and `events-feed-review-fixes`, all to `firedev/headstart-wp#47`.

### UAT checklist for the user (Gate 5)
- [ ] Read the new Gate 6 and Gate 7 in `CLAUDE.md`: do they describe how you and Nick now work?
- [ ] `tools/hs status` lists the four events tasks as with Nick, each with the pull request link.

## Deployment notes for the dev (Gate 7)
None: nothing ships to live. This task finishes with `tools/hs handover --local-only`.
