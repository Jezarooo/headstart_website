# Plan: hs packages plugins built under work/

- Task: `fix/hs-plugin-handover` · opened 2026-12-16
- Live baseline (Gate 1): `Site-Scripts/live-site-backups-2026-11-23` (not used: this task changes only the workflow tools, nothing on live)
- Roadmap: none. This is a workflow fix found on 16 Dec while closing `eca-planner`; it unblocks that task and the follow-on `eca-tokens` task.

> Approval locks this file. Any edit after approval blocks code commits until the user approves again.

## In plain English
`tools/hs` only treats files in `Site-Scripts/` and our mu-plugins as code that goes live. The ECA Catalog Browser is a whole WordPress plugin kept in `work/eca-planner/plugin/`, so `hs` can't see it. Its handover pack had to be built by hand, and the task can't be finished. After this fix, `hs` checks, lints and packages plugins kept under `work/<task>/plugin/` the same way it handles snippets. Nothing on the website changes. The risk is limited to the workflow commands, and the automated tests cover them.

## Problem / goal
- `HS_CODE_RE` (tools/lib.sh) lists only `Site-Scripts/(php|js|css)/` and `app/public/wp-content/mu-plugins/`.
- So on `feat/eca-planner`, `tools/hs handover` says "No code changes" and `tools/hs finish` stops with "Handover not built".
- The plugin's PHP is also never linted by the pre-commit hook.
- Goal: a plugin in `work/<slug>/plugin/<name>/` counts as live code. Handover ships it as one installable zip with the right steps for Nick. The hand-built ECA pack can then be recorded properly and the task finished.

## Proposed changes
**tools/lib.sh**
- Add `HS_PLUGIN_RE='^work/[^/]+/plugin/[^/]+/'` and add that path to `HS_CODE_RE`. Everything that uses `HS_CODE_RE` then sees plugins:
  - `hs lint`, which runs `php -l` on the plugin's PHP and `node --check` on its JS
  - the pre-commit lint
  - `hs status` "Changed code on this task"
  - the edit guard, which already gates `work/` code through `HS_GATED_RE`
- `hs_live_location`: a plugin file says `wp-content/plugins/<name>/ (whole plugin: upload the zip)`.
- New helper `hs_plugin_version <dir>`: reads `Version:` from the plugin's main PHP header.

**tools/hs, handover**
- Plugin files are grouped by plugin folder. Each changed plugin ships as **one** file, `files/plugins/<name>-<version>.zip`, holding the whole folder, because WordPress installs a plugin as a unit.
  - If `work/<slug>/dist/<name>-<version>.zip` exists and holds exactly the folder's files, byte for byte, that zip is used. Its sha256 then matches what was tested.
  - Otherwise a fresh zip is built from the folder. `.DS_Store` is left out.
- DEV-NOTES table row: `files/plugins/<name>-<version>.zip | new/modified | Plugins → Add New → Upload → Replace current with uploaded | download the live plugin folder first`.
- `rollback/README.txt` is written for plugins. Our live backups don't hold plugins, so the safe rollback is the folder downloaded from live before replacing.
- `handover_safety` skips plugin files. There is no live backup to compare them against, and the old-backup warning is about snippets, not plugins.
- New optional folder `work/<slug>/handover-extra/`: its files are copied into `files/` on every build. It's for reference files Nick needs, like the Apps Script source in the ECA pack. Today a rebuild deletes anything added to `files/` by hand.
- Finding the package folder: with no `HANDOVER` or `HANDOVER.pending` record, `hs` reuses the newest `Site-Scripts/handover/<slug>-*` folder that has a DEV-NOTES.md, instead of opening an empty one with today's date. That's how the hand-written ECA notes get picked up.
- The "uncommitted code" message also lists `work/` files.

**tools/tests/hs-tests.sh**
- New section "Plugin handover": a test plugin under `work/t-plug/plugin/t-plug/` (see Automated tests below).

**CLAUDE.md**
- Gate 6 gets one line: plugins kept in `work/<slug>/plugin/<name>/` ship as one zip, extra reference files go in `work/<slug>/handover-extra/`, and their rollback is the live folder downloaded first.

**After this task is finished (not part of it):** on `feat/eca-planner`:
1. `tools/hs sync` to bring the fix across.
2. Move `EcaFeed.gs.txt` into `work/eca-planner/handover-extra/`.
3. `tools/hs handover`, which reuses the existing DEV-NOTES and the tested 0.3.0 zip.
4. `tools/hs finish`.

## Risks & rollback
- Nothing on the live or local website changes; only the workflow commands.
- Risk: lint now runs on plugin files. A plugin with a PHP error can't be committed. That's intended.
- Risk: the bundled `assets/eca-planner.js` (about 400 KB) goes through `node --check`. It passes today, and the check takes under a second.
- Risk: other tasks' `work/` files are untouched. Only `work/*/plugin/*/` paths are new code.
- Rollback: revert this task's merge commit on `main` (`git revert -m 1 <merge>`). The old behaviour comes back.

## Testing strategy
### Automated (Gate 4)
- `tools/hs lint` on the changed files: `bash -n` on tools/hs and tools/lib.sh, and shellcheck-clean where the old code was.
- `tools/tests/hs-tests.sh`: all existing tests still pass, plus these new ones:
  - a PHP error in a test plugin is caught by `hs lint` and by the pre-commit hook
  - `hs status` lists the plugin files as changed code
  - handover packages `files/plugins/t-plug-1.2.3.zip` with every plugin file, and no loose plugin files
  - a matching `work/<slug>/dist/t-plug-1.2.3.zip` is reused byte for byte; a stale one is not
  - DEV-NOTES names the upload step, and `rollback/README.txt` exists
  - an old live backup doesn't block a plugin-only handover
  - `handover-extra/` files land in `files/`
  - an existing hand-written package folder is reused, and its DEV-NOTES kept
- Dry run on a throwaway clone of `feat/eca-planner` with the fix merged in. `hs handover` builds the pack, the plugin zip's sha256 still starts `11b29715dd1c894c`, and `hs finish` works.
- No URLs to check: no website change.

### UAT checklist for the user (Gate 5)
- [ ] Read the test run summary I post: all tests pass, with the new "Plugin handover" section.
- [ ] Read the dry-run result: the ECA pack rebuilt by `hs` holds the same 0.3.0 zip (same sha256 start) and the Apps Script reference file.
- None in the browser: no website change.

## Deployment notes for the dev (Gate 7)
None. This is a local workflow change; nothing ships to live. Handover is `tools/hs handover --local-only "workflow tools only"`.
