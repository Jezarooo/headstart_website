# {{TITLE}}

Handover `{{ZIP}}` · {{DATE}} · branch `{{BRANCH}}`

This file is the description of the pull request on `firedev/headstart-wp`. Paste it from "What changes" down.

## What changes
TODO: what this does and why, in a few lines a reviewer can check against the diff. Name the snippet / function / hook, and what is deliberately unchanged.

## Pages to check
TODO: full URLs on headstartphuket.com, and what each should show after deploy. Write "none" if nothing a visitor or editor sees changes.

## Anything to do in wp-admin
TODO: steps after deploy (a setting to flip, a shortcode to place, permalinks to save), in order. Write "nothing" if there is none.
- Purge WP Super Cache and Cloudflare APO after deploying if URLs, redirects or page output changed.

## Files
{{FILE_TABLE}}

A snippet keeps Nick's header in his repo (`new` in place of the number for a new one), with the code after it and no `?>` at the end. `rollback/` here holds the live version from the newest backup, for reference: in his repo git already shows the diff.

## Notes for the reviewer
TODO: anything unusual (activation order, a rewrite flush, new options or meta, files in uploads/hs-head), what was tested and how, and any question for Nick. Write "nothing" if there is none.
