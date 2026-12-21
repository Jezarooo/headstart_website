# HeadStart Phuket website — how work is done here

Read this first, every session. The rules below are enforced by git hooks (`tools/git-hooks/`) and, in Claude Code, by `.claude/settings.json` (source: `tools/claude-code/settings.json`, installed by `tools/hs setup`; `tools/hs status` warns if it is missing or out of date, and Claude Code must restart to pick up changes). If a hook blocks you, fix the cause — never bypass it.

## What this repo is
- `headstartphuket.com` — WordPress + Divi, edited on live through **Code Snippets** (PHP), **Custom CSS & JS** (JS) and `headstart-global.css`.
- Local copy: Local by Flywheel at `http://headstart.local` (WordPress root `app/public`). The mu-plugin `headstart-local-loader.php` loads every file in `Site-Scripts/php/*.php` and `Site-Scripts/js/*.js` straight into the local site — edit a file, reload, see it.
- The repo tracks **only bespoke code + workflow**: `Site-Scripts/`, our mu-plugins, `tools/`, `work/`, `docs/`, this file. WordPress core, plugins, Divi, uploads, caches and the DB are ignored on purpose.
- **The Divi 5 rebuild is a separate project**: `~/Desktop/Websites/HeadStart-V2`, with its own repo, CLAUDE.md, memory and Local site (`headstart-v2.local`). Never do V2 work from here. V2 chats only read this repo.

| Path | What it is |
|---|---|
| `Site-Scripts/php/`, `js/`, `css/` | Working copies of live snippets. The only place code is edited. |
| `Site-Scripts/plugins/<name>/` | Working copies of our own WordPress plugins, mirroring `wp-content/plugins/<name>/` on live (first: `headstart-eca-planner`). Same gates as snippets. |
| `Site-Scripts/js/MANIFEST.tsv` | Readable JS name ↔ live file in `uploads/hs-head/` (hash names), in live load order. The local loader and `hs handover`/`drift` use it. |
| `Site-Scripts/live-site-backups-YYYY-MM-DD/` | Read-only snapshots of live exports (Gate 1). Never edited. |
| `Site-Scripts/Latest-Drop/` | Where the user drops new live exports. Not tracked. |
| `Site-Scripts/handover/<slug>-<date>/` | Per-task handover record: the changed files, the live versions they replace, and `DEV-NOTES.md`, which becomes the pull request description. Not sent anywhere (before 21 Dec 2026 these were zipped and sent). |
| `work/<slug>/` | Per-task plan, approval, UAT and handover records. |
| `DEPLOY-LOG.md` | What went live, when, and through which pull request. Written by `tools/hs deployed` only. |
| `tools/hs` | The workflow CLI. Every key action goes through it. |
| `tools/learning/snippets.tsv` | The learning snippets the hook draws on. |
| `tools/tests/hs-tests.sh` | Tests for `tools/hs`. Run them in a throwaway clone (the script does this) after changing the workflow. |
| `_archive/` | Retired material (old Antigravity setup, raw drops). Not tracked; don't touch. |
| `.hs-outbox/` | Git bundles waiting to be pushed from a cloud session. Not tracked. |

## Where you are running
- **Claude Code on the Mac**: repo is the project dir; run `tools/hs …` directly. PHP lint uses Local's PHP automatically.
- **Claude (cloud) linked to the Mac**: use the device shell; repo is at `$HOME/mnt/HeadStart` → `cd "$HOME/mnt/HeadStart" && tools/hs status`. That shell has **no PHP and no network**, so for lint: stage the changed PHP files into the cloud container, run `php -l` there, and only if they pass record it in the device shell with `HS_EXTERNAL_LINT="php <version> (cloud container)" tools/hs receipt <files>`. To check pages on `http://headstart.local`, use the built-in browser on the Mac (or ask the user); the device shell can't reach it.
- **Cloud sessions: verify every file copied to the Mac.** A copy can report success before the file lands. After each copy, compare `shasum -a 256` of the source with the file in `$HOME/mnt/HeadStart`; re-copy until they match, before committing.
- Start every session with `tools/hs status`, then open the roadmap (below).
- **One agent at a time.** Antigravity is retired (13 Oct 2026). Two agents in this repo at once emptied git's index once already; if the user has another agent open, ask them to close it before you commit.
- **Commits are race-proof inside `tools/hs`** (14 Oct 2026). Over the shared folder, git's index was found empty mid-commit three times. hs now commits with a private index outside the repo, with git's auto-maintenance off, and checks every commit: one that comes out empty or deletes more than 10 files is undone on the spot (files untouched) with a "Safety check" message. If you see it: `tools/hs status`, then retry; tell the user if it repeats. That's one more reason to commit only through `tools/hs`. `gc.auto` is off, so run `git gc` on the Mac now and then.

## Roadmap
The backlog lives at https://claude.ai/artifact/P4EJxEfEyXTeYLGYaCjshZ (replaced 9 Nov 2026; items in its `items` collection; read and write it with the ArtifactData tool). Every task links to a roadmap item; move the item's status at each gate: Planning → Approved → Building → UAT → Ready for dev → Live (or Parked). "Ready for dev" means finished here; put the pull request link in the item's `note` once there is one. Put the task branch in its `task` field. If the roadmap can't be opened, say so and carry on: it doesn't block the work.

**Ideas inbox.** Jeremy drops ideas from the Claude app (project "HeadStart - IDEAS") into the Claude Doc **HeadStart Ideas**: https://claude.ai/artifact/SVeDk6uErXcAebcajusjBc. At a natural break, or when he asks, read its "New ideas". File each one about the live site as a roadmap item (status Planning, his words in `note`, never reworded), then move the entry to "Handled" with a line naming the item id. Leave rebuild ideas (design, header, presets, Divi 5) for a V2 chat, and ask if it's unclear which side an idea belongs to.

## Chat names
Rename each chat in your first reply, once you know the work (`set_session_title` with `"self"`), and again if the scope changes. Session start prints a `[title]` reminder, because a hook can't rename a chat. The sidebar shows about 28 characters, so the important part goes first. HeadStart chats sit in the sidebar group "HeadStart Website".

| Work | Pattern | Example |
|---|---|---|
| Task: plan or build | `<short slug> · <stage>` | `eca-planner · Build` |
| Task: plan review | `<short slug> · Review` | `eca-planner · Review` |
| Task: Jeremy's UAT | `<short slug> · UAT` | `eca-planner · UAT` |
| Pull request / deploy with Nick | `Ship · <what>` | `Ship · Events sync PR` |
| Snapshot, drift, sync | `Sync · <what>` | `Sync · 27 Nov export` |
| Question or investigation | `Q · <what>` | `Q · Cache purge` |
| Housekeeping, workflow | `Tidy · <what>` | `Tidy · Workflow review` |
| Copy, Weekly, briefing | `Copy · <what>` | `Copy · Weekly 12` |
| Ideas | `Ideas · <what>` | `Ideas · Inbox` |

## Explain as you go
Jeremy is learning git, devops, programming and architecture through this work. After each meaningful step, say what you did, why, and the concept behind it (commit, push, branch, merge, redirect, and so on) in plain language, using the real work as the example. Keep it short, and don't assume he already knows a term.

Learning snippets are separate and automatic: the `tools/hs hook learn` hook fires on real events, at most once every `HS_LEARN_COOLDOWN_MIN` minutes (`tools/lib.sh`). When one arrives, include it in your next message. If he says `skip`, they stop until tomorrow. `tools/hs learned` shows his log.

## The gates

**Gate 1 — Live baseline.** Before planning a task that touches live code, make sure the newest `live-site-backups-*` is current (`tools/hs start` warns when it is over 7 days old). If not, ask the user to export from live into `Site-Scripts/Latest-Drop/`:
  - the Code Snippets export (zip) → `Latest-Drop/` (snapshot unzips it; put the PHP in `php/` if you tidy first);
  - the global stylesheet (`core.css`) → `Latest-Drop/css/`;
  - the Divi head code (Divi → Theme Options → Integration → head) saved as an `.html` file → `Latest-Drop/js/`; then the user runs `tools/hs fetch-js` in Terminal on the Mac, which downloads every `uploads/hs-head/*.js` it links to under its live name (Claude can't reach the live site).
  - for a task that touches one of our plugins: the live `wp-content/plugins/<name>/` folder (from Nick's repo firedev/headstart-wp, read only, or the server) → `Latest-Drop/plugins/<name>/`. `drift` then compares it file by file; without it `drift` says NO LIVE COPY and the handover tells the dev to download the live folder before replacing files.
  Then on `main` run `tools/hs snapshot`. It unpacks to a dated read-only backup, commits it, and prints drift (DIFFERS / LIVE ONLY / LOCAL ONLY) against the working copies. `drift` and `handover` read the snippets inside the JSON export without changing it. On an open task branch, run `tools/hs sync` to bring the new snapshot across (branches don't see what lands on `main` until it is merged in). Resolve drift on the task branch by copying from the backup into `Site-Scripts/php|js|css` (JS: rename to the clean name from MANIFEST.tsv; a snippet in the JSON export: `hs_backup_read` in `tools/lib.sh`). **Another developer, Nick (firedev), edits live directly**, so snapshot before every task and expect drift.

**Gate 2 — Plan & approval.** `tools/hs start <feat|fix> <slug> "Title"` creates the branch and `work/<slug>/plan.md`. Fill every `TODO:` (problem, file-by-file changes, risks & rollback, automated tests, UAT checklist, deploy notes), commit it with `tools/hs save`, then give the user the plan's link and a short summary and ask for approval (in the cloud, use AskUserQuestion with an "APPROVED" option; in Claude Code the user sends `approved` as the whole message, or starts a message with `APPROVED`, and the hook records it). A Stop hook blocks a reply without the link while a finished plan is waiting. `tools/hs plan` opens a plan; `tools/hs plan --diff` shows what changed since the last approval.
- **Never run `hs approve` or `hs uat` on your own judgement** — they record the user's decision. In Claude Code the guard blocks you from running them at all. If an approval arrives while you are mid-task, it may not reach the hook: finish the turn and ask the user to send it again. Cloud sessions don't run these hooks: only after the user explicitly approves, record it with `tools/hs approve --via "<quote the user's words>"`.
- Until approved, code commits are blocked. If `plan.md` changes after approval, code commits are blocked again until the user re-approves.

**Gate 3 — Build.** Edit only working copies on the task branch. Commit after each meaningful step with `tools/hs save -m "<type>(<scope>): <message>"` (types: feat fix chore docs refactor test style perf plan handover snapshot deploy). Small, frequent commits. Never `git add`/`git commit` by hand on `main`.

**Gate 4 — Automated checks.** `tools/hs lint` (PHP + JS on everything changed in the task); the pre-commit hook also lints every staged file. Then run the plan's endpoint checks against `http://headstart.local` and report status codes.

**Gate 5 — UAT.** Give the user the UAT checklist from the plan. When they confirm it passed (or agree none is needed, and why), they send `UAT PASSED` and the hook records it; in a cloud session, record it with `tools/hs uat --via "<their words>"`.

**Gate 6 — Handover: a pull request on Nick's repo.** Finished work reaches the live site as a pull request (PR) on `firedev/headstart-wp`, where Nick reviews, merges and deploys. No zip is built or sent (changed 21 Dec 2026).

1. **Record it here.** `tools/hs handover` builds `Site-Scripts/handover/<slug>-<date>/` with `files/` (exactly what changed), `rollback/` (the matching live versions from the newest backup) and a `DEV-NOTES.md` scaffold in the shape of Nick's PR description: What changes, Pages to check, Anything to do in wp-admin, the Files table (with each file's place in his repo) and Notes for the reviewer. It stops if the task changes a file where live no longer matches `main`, or if the newest backup is over 7 days old: get a fresh export, `tools/hs snapshot` on `main`, `tools/hs sync` on the branch, and retry. If the difference is understood and intended, use `--accept-drift "why"`, which is recorded in the notes. Local-only mu-plugins are left out automatically. Complete every `TODO:`, run `tools/hs handover` again to record and commit, then `tools/hs finish` to merge into `main` and tag it. A task that ships nothing to live (tooling, docs) uses `tools/hs handover --local-only "why"` instead and is tagged `local/…`.
2. **Ask before the pull request.** Opening or updating a PR publishes the work to Nick. Do it only when the user says to, in their own words, in this chat.
3. **Open it**, following his `CONTRIBUTING.md` (read it each time; it is his to change):
   - Work in a separate checkout of `firedev/headstart-wp`, outside this repo and outside `Site-Scripts/`. Never copy his repo into this one.
   - Branch from fresh `master`: `git switch master && git pull && git switch -c <short-name>`.
   - Copy each file to the path in the Files table. His `wp/origin/` mirrors live, so the PR diff is exactly what changes on live.
     - **Existing snippet** (`wp/origin/snippets/NNN-<Name>.php`): keep his header as it is and replace only the code under it. Our working copy starts with `<?php` and a `/** Name */` block; neither goes across.
     - **New snippet**: `wp/origin/snippets/new-<Name>.php`, with a header copied from an existing snippet, `new` where the number goes, and `active`, `scope` and `priority` filled in. No `?>` at the end.
     - **JS**: `wp/origin/hs-head/<readable-name>.js`; his deploy adds the hash name.
     - **CSS**: edit the file under `wp/origin/custom-css-js/` in place. Never a whole-file copy of `core.css`: live drifts, so apply only our change.
     - **Our plugins**: `wp/wp-content/plugins/<name>/…`, file by file.
   - If his mirror of a file differs from our `main` copy before our change, stop: live has moved. Go back to Gate 1.
   - Run his `bin/check-pr`, push the branch, and open the PR against `master` with `DEV-NOTES.md` (from "What changes" down) as the description. Several tasks can go in one PR.
4. **Record the link**: on `main`, `tools/hs pr <slug> <url>` for each task the PR carries, then push `main`. `tools/hs status` lists what is with Nick and where.
5. **Review.** His checks, CodeRabbit and an agent review run on the PR. A comment that needs a code change is a new `fix` task here, through every gate, pushed to the same PR branch afterwards; answer the review on the PR. Never change code only in his repo: this repo stays the source.

**Gate 7 — Deployed.** Merged is not live: an agent deploys after the merge and comments **live** on the PR. When the user confirms it is live: `tools/hs deployed <slug> --note "..."` logs it in `DEPLOY-LOG.md` with the PR link and tags it. Remind them of the post-deploy steps: permalinks flush if routing changed, purge WP Super Cache, purge Cloudflare APO, smoke checks.

## Getting work to GitHub (github.com/Jezarooo/headstart_website)
After `snapshot`, `finish`, `pr` and `deployed`, get `main` onto GitHub the same turn:
- **Mac (Claude Code or the user):** `git push origin main --follow-tags`.
- **Cloud session:** the device shell has no network. Run `tools/hs publish` (writes `.hs-outbox/push-*.bundle`), stage that file into the container, `git fetch <bundle> main:refs/remotes/mac/main` plus the tags in a clone of the GitHub repo, `git push origin mac/main:main` and the tags, then `tools/hs publish --done` in the device shell. The cloud session cannot delete remote branches or push tags: task tags reach GitHub when the user runs, on the Mac, `git push origin 'refs/tags/local/*' 'refs/tags/handover/*' 'refs/tags/deploy/*'` (never `--tags`: the archive tag is ~300 MB).

## Never
- Edit anything in `live-site-backups-*` or `_archive/`.
- Use `--no-verify`, change `core.hooksPath`, set `HS_ALLOW_MAIN`, or otherwise get around a hook.
- Commit or merge on `main` except through `tools/hs` (snapshot, finish, deployed).
- Force-push, `git reset --hard`, `git clean -f`, or `rm -rf` — move unwanted things to `_archive/` and tell the user.
- Approve your own plan or UAT, or write `work/*/APPROVAL`, `work/*/UAT` or `DEPLOY-LOG.md` by hand.
- Push to `master` on `firedev/headstart-wp`, merge or close a pull request there, or open or update one without the user's go. That repo is Nick's.
- Commit secrets, DB dumps, or anything from `app/` outside our mu-plugins.
- Delete more than 10 tracked files in one commit (`HS_ALLOW_BULK_DELETE=1` is the user's call, never an agent's).

## Live-site facts worth remembering
- Caching: WP Super Cache on the server, Cloudflare APO at the edge. Any change to URLs, redirects or page output needs both purged after deploy, or visitors keep seeing the old result.
- Routing / rewrite-rule changes need Settings → Permalinks → Save on live.
- Social previews come from Yoast SEO Premium Open Graph tags; WhatsApp and Facebook crawlers get through Cloudflare.
