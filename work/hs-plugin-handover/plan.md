# Plan: hs packages plugins built under work/

- Task: `fix/hs-plugin-handover` · opened 2026-12-16
- Live baseline (Gate 1): `Site-Scripts/live-site-backups-2026-11-23` (it holds no plugins; the plugin baseline is Nick's live 0.3.1, see below)
- Roadmap: none. This is a workflow fix found on 16 Dec while closing `eca-planner`. It is needed before the `eca-tokens` task (the plugin reads V2's tokens).

> Approval locks this file. Any edit after approval blocks code commits until the user approves again.

## In plain English
Our own WordPress plugins become a normal part of this repo, kept the same way as snippets. The first one is the ECA Catalog Browser. It gets a permanent home at `Site-Scripts/plugins/headstart-eca-planner/`, a working copy that mirrors `wp-content/plugins/headstart-eca-planner/` on live. It starts from the version Nick put live (0.3.1). `tools/hs` then lints it, checks it against live, and hands changed files to Nick file by file like any snippet, with no zip. Nothing on the website changes. The risk is limited to the workflow commands, and tests cover them.

## Problem / goal
- `tools/hs` only knows about snippets, JS, CSS and our mu-plugins. The ECA plugin sits in the task folder `work/eca-planner/plugin/`, so `hs` can't lint it, see drift or package it. Its 0.3.0 pack was built by hand, and the task can't be finished.
- Nick has since put it live as **0.3.1**: his review fixes in firedev/headstart-wp commits deeda1a, 2de1aa8 and 5ee4f23, plus d3d8a5c for the Apps Script. Our copy is behind live.
- Goal: plugins live in one fixed place, start from what's live, and go through the same gates as everything else.

## Before this task (on `feat/eca-planner`, with Jeremy's OK)
Close the ECA task as already live:
1. `tools/hs handover --local-only "Nick shipped our 0.3.0 pack as 0.3.1 (firedev/headstart-wp deeda1a, 2de1aa8, 5ee4f23); nothing more ships from this branch"`
2. `tools/hs finish`
3. `tools/hs deployed eca-planner --note "live as 0.3.1 by Nick, 16 Dec 2026"`

Then `tools/hs sync` brings `main`, with `work/eca-planner/`, onto this branch.

## Proposed changes
**New home: `Site-Scripts/plugins/headstart-eca-planner/`**
- Copied from Nick's live 0.3.1 folder (the hub's read-only clone of firedev/headstart-wp), without the macOS `._*` files.
- Nick also changed `apps-script/EcaFeed.gs`. That goes to `work/eca-planner/apps-script/EcaFeed.gs` so our copy matches what runs in the sheet.
- `work/eca-planner/plugin/` is moved to `_archive/` and the user is told. From now on there is one copy only.
- The React source stays in `work/eca-planner/app/` for now. Moving it, and pointing its build at the new home, is done in the `eca-tokens` task, which rebuilds the plugin anyway. That task also has to put Nick's bundled-list filter (2de1aa8) into our data script; otherwise the next build undoes it.

**tools/lib.sh**
- `HS_CODE_RE` adds `Site-Scripts/plugins/`. That gives lint, the pre-commit lint, `hs status`, the edit guard and the handover all at once.
- `hs_live_location`: `Site-Scripts/plugins/<rel>` → `wp-content/plugins/<rel>`.
- `hs_backup_read`: a plugin file is looked up by its full path in the backup (`<backup>/plugins/<rel>`), never by file name alone. Every plugin has an `index.php`, so name-only lookups would mix them up.

**tools/hs**
- `drift`: plugin files in a backup are compared path by path with `Site-Scripts/plugins/` (DIFFERS / LIVE ONLY / LOCAL ONLY). They're no longer listed as loose LIVE ONLY snippets.
- `snapshot`: removes `._*` files as well as `.DS_Store`.
- `handover`: changed plugin files are listed one by one in DEV-NOTES, with their `wp-content/plugins/…` path. Rollback copies come from the backup when it has them; otherwise the existing note says "check live before replacing". `handover_subpath` already turns `Site-Scripts/plugins/x` into `plugins/x`.
- The "uncommitted code" message includes `Site-Scripts/plugins/`.

**.gitignore**: ignore `._*`.

**CLAUDE.md**
- The table gets a `Site-Scripts/plugins/` row.
- Gate 1: when a task touches one of our plugins, the export also includes `wp-content/plugins/<name>/` copied into `Latest-Drop/plugins/<name>/`, from Nick's repo or by SFTP.

**tools/tests/hs-tests.sh**: a new section, "Plugins".

## Risks & rollback
- No website change.
- Plugin PHP and JS are now linted on commit. A broken plugin can't be committed, which is intended. The built `assets/eca-planner.js` (about 400 KB) passes `node --check` in under a second.
- Until a Gate 1 export includes the plugin folder, `drift` can't compare the plugin with live and the handover can't add a rollback copy. The handover says so in DEV-NOTES.
- Rollback: revert the merge on `main`. The old copy is kept in `_archive/`.

## Testing strategy
### Automated (Gate 4)
- `bash -n tools/hs tools/lib.sh`; `tools/hs lint` on the plugin; `php -l` passes on all its PHP.
- `tools/tests/hs-tests.sh`: all existing tests still pass, plus these new ones:
  - a PHP error in `Site-Scripts/plugins/t-plug/` is blocked by `hs lint` and by the pre-commit hook
  - `hs status` lists changed plugin files
  - the handover packages `files/plugins/t-plug/t-plug.php` with `wp-content/plugins/t-plug/t-plug.php` as its live location
  - a backup with `plugins/t-plug/` gives the rollback copy by full path
  - a same-named `index.php` from another plugin is never picked up
  - `drift` reports a changed plugin file as DIFFERS, not LIVE ONLY
  - `snapshot` drops `._*` files
- Check: `Site-Scripts/plugins/headstart-eca-planner/` matches Nick's 0.3.1 folder file for file (sha256, `._*` left out).

### UAT checklist for the user (Gate 5)
- [ ] The plugin folder is at `Site-Scripts/plugins/headstart-eca-planner/` and says Version 0.3.1.
- [ ] The test summary I post shows all tests passing, with the new "Plugins" section.
- [ ] `tools/hs status` on a test change to the plugin lists it as changed code.
- No browser check: no website change.

## Deployment notes for the dev (Gate 7)
None. This is a local workflow change plus copying in what's already live; nothing ships. Handover is `tools/hs handover --local-only "workflow tools; plugin copied from live 0.3.1"`.
