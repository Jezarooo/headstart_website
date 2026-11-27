# Plan: Tidy: chat naming reminder and ideas inbox in the workflow

- Task: `feat/tidy-names-ideas` · opened 2026-11-27
- Live baseline (Gate 1): `Site-Scripts/live-site-backups-2026-11-23`
- Roadmap: `tidy-names-ideas`

> Approval locks this file. Any edit after approval blocks code commits until the user approves again.

## In plain English
Every new Claude Code chat in this project gets one extra reminder line at the start: rename this chat to the naming pattern. CLAUDE.md gains three short rules: how chats are named, where ideas arrive (the HeadStart Ideas doc) and what Claude does with them, and that the V2 rebuild is its own project in its own folder. Nothing on the website changes. The worst case is a wrong or missing reminder line, which is fixed with one more commit.

## Problem / goal
The 27 Nov workflow review agreed three things that currently live only in Claude's memory: the chat naming convention, the ideas inbox, and keeping V2 work out of this repo. Memory can be lost or skipped. Rules that matter belong in CLAUDE.md, which every session reads, and the naming reminder belongs in the session-start hook, as the review proposed. A hook is a shell script: it can print a reminder but can't rename a chat, so Claude still does the renaming.

## Proposed changes
- `tools/hs` — in `cmd_status`, brief mode only (what the SessionStart hook runs): print one more line after the health checks, `[title] Rename this chat to the naming convention (CLAUDE.md → Chat names) once the work is known.` The full `tools/hs status` the user runs by hand stays unchanged.
- `CLAUDE.md`
  - New section **Chat names**: the pattern table (`<slug> · Plan/Build/Review/UAT`, `Ship · …`, `Sync · …`, `Q · …`, `Tidy · …`, `Copy · …`, `Ideas · …`). Rename in the first reply with the rename tool, and again if the scope changes. HeadStart chats go in the sidebar group "HeadStart Website".
  - Under **Roadmap**: the ideas inbox. The Claude app project "HeadStart - IDEAS" drops ideas into the Claude Doc HeadStart Ideas (link). At a natural break, or when Jeremy asks, Claude files each New idea as a roadmap item (status Planning, his words in `note`) and moves the entry to Handled with the item id. Rebuild ideas are left for V2 chats.
  - Under **What this repo is**: one line saying the Divi 5 rebuild is a separate project at `~/Desktop/Websites/HeadStart-V2` (its own repo, CLAUDE.md and Local site `headstart-v2.local`). Never do V2 work from here, and V2 chats only read this repo.
- `tools/tests/hs-tests.sh` — two checks: `hs status --brief` prints the `[title]` line, and full `hs status` doesn't.
- Afterwards, outside the repo: the matching memories become pointers to CLAUDE.md, so the rule lives in one place.

## Risks & rollback
- Local workflow only. Nothing goes to live, so there is no cache, permalink or snippet risk.
- The hook change is one `echo` in brief mode. If it misbehaves, revert the commit (`git revert`) and run `tools/hs setup`. `.claude/settings.json` doesn't change, so Claude Code needs no restart.
- Run the test suite in its throwaway clone, as CLAUDE.md requires after any workflow change.

## Testing strategy
### Automated (Gate 4)
- `tools/hs lint` (nothing in the code paths changes, so expect nothing to lint).
- `bash -n tools/hs` for syntax.
- `tools/tests/hs-tests.sh`: all checks pass, including the two new ones.
- No endpoint checks: no page output changes.

### UAT checklist for the user (Gate 5)
- [ ] Start a new Claude Code chat in this project: the status block at the top ends with the `[title]` line.
- [ ] In that chat, Claude renames it to the convention in its first reply.
- [ ] Open CLAUDE.md and check that the Chat names section, the ideas inbox and the V2 line read right.

## Deployment notes for the dev (Gate 7)
None. Local-only tooling and docs: closed with `tools/hs handover --local-only "workflow tooling and docs; nothing ships to live"`, then `tools/hs finish` and a push of `main` to GitHub.
