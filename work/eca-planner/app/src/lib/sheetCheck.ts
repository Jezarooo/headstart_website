/**
 * Data check for the ECA team: reads the same feed the website reads (the Apps Script JSON) and lists the rows
 * the website can't read, or reads differently from what the sheet seems to mean. Run with `npm run sheet:check`.
 *
 * Only rows parents would see are checked (duty, internal and private-lesson rows are left out, as on the site).
 * The Apps Script already drops Cancelled / Remove ECA rows and copies of the header row, so those don't appear here.
 */
import { daysOf, kindOf, num, packageCodes, skipReason, titleYears, type Feed, type FeedRow } from './feed';
import type { Campus } from '../types';

export interface Finding { campus: Campus; row: number; code: string; title: string; problem: string; details: string }

export const PROBLEMS = [
  'Unusual Unique Code', 'Code with no activity', 'Unusual Type', 'Day not readable', 'No day or time',
  'Time not in the usual format', 'Group size not readable', 'Formula error in fees', 'No years ticked',
  "Year ticks don't match title", 'Primary and Secondary rows differ', 'Combined row repeats single rows',
  'Same activity under two codes',
] as const;

const KNOWN_TYPES = new Set([
  'HeadStart ECAs', 'Boosters', 'Extension Programmes(VAPPs, AEN, EAL)', 'Academies', 'HeadStart Fee Paid ECAs',
  'Fee Paid ECAs with Outside Providers', 'Fee Paid ECAs by Outside Providers', 'Duty',
]);
const DAY_WORD = /^(mon|tue|tues|wed|thu|thur|thurs|fri|sat)[a-z]*$/i;
const TIME_OK = /^\d{1,2}:\d{2}\s*[-–]\s*\d{1,2}:\d{2}$/;
const CAPACITY_OK = /^\d+\s*-\s*\d+$/;
const ERROR = /^#(N\/A|REF!|VALUE!|DIV\/0!|NAME\?|NUM!|NULL!)$/i;
const FEE_LABELS = ['weeks', 'fee per session', 'admin fee', 'total'];
// Year columns: Pre School, Early Years, Reception, then Year 1 … Year 13.
// Ticks are TRUE/FALSE in the feed, so "tick not readable" can't happen here.
const yearNumbers = (years: boolean[]) => years.map((on, i) => (on ? i - 2 : null)).filter((y): y is number => y !== null && y >= 1);
const minutes = (hhmm: string) => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };
const span = (ys: number[]) => (ys.length > 1 ? `Years ${Math.min(...ys)} to ${Math.max(...ys)}` : `Year ${ys[0]}`);

export function checkFeed(feed: Feed): Finding[] {
  const out: Finding[] = [];
  (['chaofah', 'cherngtalay'] as Campus[]).forEach((campus) => {
    const rows = feed.campuses[campus].rows;
    const add = (r: FeedRow, problem: string, details: string) => out.push({ campus, row: r.row, code: r.code, title: r.title, problem, details });

    // Rows parents would see (package rows included: they are reported below rather than silently dropped).
    const shown: FeedRow[] = [];
    rows.forEach((r) => {
      if (!r.title) { add(r, 'Code with no activity', 'This row has a Unique Code but no programme name.'); return; }
      const reason = skipReason(r);
      if (reason === 'duty' || reason === 'internal') return;
      if (!/^[0-9A-F]{8}$/.test(r.code)) add(r, 'Unusual Unique Code', `Code "${r.code}" is not 8 capital letters/digits like the others.`);
      if (reason === 'private lesson') return; // left out of the website for now (decision pending), so not checked
      if (!KNOWN_TYPES.has(r.type.trim())) add(r, 'Unusual Type', `Type is "${r.type.trim() || '(blank)'}", not one of the standard types.`);

      const day = r.day.trim();
      const time = r.time.trim();
      const bad = day.split(/[/,&]| and /i).map((p) => p.trim()).filter((p) => p && !DAY_WORD.test(p));
      if (day && bad.length) add(r, 'Day not readable', `Day of the Week is "${day}"; the website can't read "${bad.join(', ')}".`);
      if (!day || !time) add(r, 'No day or time', `Day: "${day || '(blank)'}", Time: "${time || '(blank)'}".`);
      else if (!TIME_OK.test(time)) add(r, 'Time not in the usual format', `Time is "${time}". The usual format is "15:30 - 16:20".`);
      else {
        const [a, b] = time.match(/\d{1,2}:\d{2}/g)!;
        if (minutes(b) <= minutes(a)) add(r, 'Time not in the usual format', `Time "${time}" ends before it starts.`);
      }
      if (r.capacity.trim() && !CAPACITY_OK.test(r.capacity.trim())) add(r, 'Group size not readable', `Min-Max is "${r.capacity.trim()}". The usual format is "5 - 12".`);
      // Only the term the website shows (Terms 2 & 3); Term 1 is over.
      const errors = r.t23.map((v, i) => [i, v] as const)
        .filter(([, v]) => ERROR.test((v ?? '').trim())).map(([i]) => `T2&3 ${FEE_LABELS[i]}`);
      if (errors.length) add(r, 'Formula error in fees', `${errors.join(', ')} show a formula error (e.g. #N/A).`);
      shown.push(r);
    });

    // Rows with the same code are one activity on the website (Primary and Secondary sections).
    const byCode = new Map<string, FeedRow[]>();
    shown.forEach((r) => byCode.set(r.code, [...(byCode.get(r.code) ?? []), r]));
    byCode.forEach((group) => {
      const together = group.length > 1 ? ` (rows ${group.map((r) => r.row).join(' and ')} together)` : '';
      const years = [...new Set(group.flatMap((r) => yearNumbers(r.years)))].sort((a, b) => a - b);
      if (!group.some((r) => r.years.some(Boolean))) {
        group.forEach((r) => add(r, 'No years ticked', `No year groups ticked${together}.`));
      } else {
        const named = titleYears(group[0].title);
        const missing = named.filter((y) => !years.includes(y));
        const extra = years.filter((y) => !named.includes(y));
        if (named.length && (missing.length || extra.length)) {
          const bits = [`Title says ${span(named)}`];
          if (missing.length) bits.push(`not ticked: ${missing.join(', ')}`);
          if (extra.length) bits.push(`ticked but not in title: ${extra.join(', ')}`);
          group.forEach((r) => add(r, "Year ticks don't match title", `${bits.join('; ')}${together}.`));
        }
      }
      if (group.length > 1) {
        const fields: Array<[string, (r: FeedRow) => string]> = [
          ['title', (r) => r.title], ['day', (r) => r.day], ['time', (r) => r.time], ['group size', (r) => r.capacity],
          ['type', (r) => r.type], ['Term 1 fee', (r) => String(num(r.t1[3]))], ['Terms 2&3 fee', (r) => String(num(r.t23[3]))],
        ];
        const differs = fields.filter(([, get]) => new Set(group.map(get)).size > 1).map(([name]) => name);
        if (differs.length) {
          group.forEach((r) => add(r, 'Primary and Secondary rows differ',
            `Same code as row ${group.filter((o) => o !== r).map((o) => o.row).join(', ')}; differs in ${differs.join(', ')}.`));
        }
      }
    });

    // Academy "package" rows: a several-day row whose days are all listed again as single-day rows.
    const packages = packageCodes(shown);
    shown.filter((r) => packages.has(r.code)).forEach((r) => {
      const singles = shown.filter((o) => o.title === r.title && daysOf(o.day).length === 1).map((o) => o.row);
      add(r, 'Combined row repeats single rows',
        `This row covers "${r.day}", and rows ${singles.join(', ')} list the same title on single days. The website leaves this row out so parents don't see it twice.`);
    });

    // The same activity under two codes: same name, day and time, different codes.
    const bySlot = new Map<string, FeedRow[]>();
    shown.forEach((r) => {
      const key = [r.title.trim().toLowerCase().replace(/\s+/g, ' '), daysOf(r.day).join('+'), r.time.replace(/\s/g, '')].join('|');
      bySlot.set(key, [...(bySlot.get(key) ?? []), r]);
    });
    bySlot.forEach((group) => {
      const codes = [...new Set(group.map((r) => r.code))];
      if (codes.length < 2 || kindOf(group[0].type, group[0].section) === null) return;
      group.forEach((r) => add(r, 'Same activity under two codes',
        `Rows ${group.map((o) => `${o.row} (${o.code})`).join(' and ')} have the same name, day and time but different codes, so the website shows it twice.`));
    });
  });
  const order = (f: Finding) => `${f.campus}|${String(f.row).padStart(5, '0')}|${PROBLEMS.indexOf(f.problem as (typeof PROBLEMS)[number])}`;
  return out.sort((a, b) => order(a).localeCompare(order(b)));
}

const CAMPUS_NAME: Record<Campus, string> = { chaofah: 'Chaofah City', cherngtalay: 'Cherngtalay' };

/** CSV for the check sheet: one line per finding. */
export function toCsv(findings: Finding[]): string {
  const cell = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
  const head = ['Campus', 'Row', 'Unique Code', 'Programme', 'Problem', 'Details'];
  return [head, ...findings.map((f) => [CAMPUS_NAME[f.campus], f.row, f.code, f.title, f.problem, f.details])]
    .map((line) => line.map(cell).join(',')).join('\n') + '\n';
}
