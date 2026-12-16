/**
 * npm run sheet:check -- [feed address or JSON file] [output CSV]
 *
 * Reads the ECA sheet the same way the website does (the Apps Script web app, or a saved copy of its JSON),
 * prints a summary and writes the check list as CSV for the "ECA sheet: website data check" sheet.
 * With no arguments it reads ECA_FEED_URL, or the bundled copy in src/data/feed-snapshot.json.
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { isFeed, type Feed } from '../src/lib/feed';
import { checkFeed, toCsv } from '../src/lib/sheetCheck';

const here = dirname(new URL(import.meta.url).pathname);
const source = process.argv[2] ?? process.env.ECA_FEED_URL ?? resolve(here, '../src/data/feed-snapshot.json');
const today = new Date().toISOString().slice(0, 10);
const target = process.argv[3] ?? resolve(here, `../../data-checks/sheet-check-${today}.csv`);

async function load(from: string): Promise<Feed> {
  if (/^https:\/\//.test(from)) {
    const reply = await fetch(from, { redirect: 'follow' });
    if (!reply.ok) throw new Error(`The feed answered with status ${reply.status}`);
    return reply.json() as Promise<Feed>;
  }
  return JSON.parse(readFileSync(from, 'utf8')) as Feed;
}

const feed = await load(source);
if (!isFeed(feed)) throw new Error('That is not an ECA feed (feedVersion 1 with both campuses).');
const findings = checkFeed(feed);
mkdirSync(dirname(target), { recursive: true });
writeFileSync(target, toCsv(findings));

const counts = new Map<string, number>();
findings.forEach((f) => counts.set(f.problem, (counts.get(f.problem) ?? 0) + 1));
console.log(`Sheet as of ${feed.generatedAt}: ${feed.campuses.chaofah.rows.length} Chaofah and ${feed.campuses.cherngtalay.rows.length} Cherngtalay rows.`);
console.log(`${findings.length} findings:`);
[...counts].sort((a, b) => b[1] - a[1]).forEach(([problem, n]) => console.log(`  ${String(n).padStart(3)}  ${problem}`));
console.log(`Written to ${target}`);
