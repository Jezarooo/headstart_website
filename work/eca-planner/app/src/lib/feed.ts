/**
 * Turns the ECA sheet feed (from the Apps Script web app, see apps-script/EcaFeed.gs) into the list the
 * ECA Catalog Browser shows. The same code reads the copy bundled with the plugin, so the fallback and the
 * live list can never disagree on the rules.
 *
 * Rules (plan.md, Round 3):
 * - Years come from the sheet's year ticks. The title is only used by the data check.
 * - Rows with the same Unique Code on one campus are one activity (an ECA open to Primary and Secondary is
 *   listed once per section, each row ticking that section's years). Its years are all the rows' ticks.
 * - Left out: duty, staff, parents, rainy-day and monitoring rows; private lessons (their own format);
 *   rows with no readable day/time or no years ticked; academy "package" rows whose days are all listed
 *   as single-day rows too (until the ECA team says which ones parents pick).
 * - Fees that are blank, "-" or a formula error (#N/A) are null, which the browser shows as "TBC".
 */
import type { Campus, Grade, ProgramKind, Session, Weekday } from '../types';
import { grades as GRADE_ORDER } from '../types';

export const FEED_VERSION = 1;

export interface FeedRow {
  row: number;
  code: string;
  title: string;
  section: string;
  day: string;
  time: string;
  location: string;
  capacity: string;
  type: string;
  /** weeks, fee per session, admin fee, total */
  t1: string[];
  t23: string[];
  /** Pre School, Early Years, Reception, Year 1 … Year 13 */
  years: boolean[];
  description: string;
}

export interface Feed {
  feedVersion: number;
  generatedAt: string;
  campuses: Record<Campus, { banner: string; rows: FeedRow[] }>;
}

export interface TermFees { weeks: number | null; perSession: number | null; admin: number | null; total: number | null }

export interface CatalogActivity {
  key: string;
  id: string;
  sourceRows: number[];
  campus: Campus;
  title: string;
  section: string;
  group: string;
  kind: ProgramKind;
  quotaBased: boolean;
  feeThb: number;
  teacher: null;
  location: string | null;
  capacityMin: number | null;
  capacityMax: number | null;
  grades: Grade[];
  sessions: Session[];
  offCampus: boolean;
  invitationOnly: boolean;
  selectable: true;
  dataNote: null;
  provider: string | null;
  terms: Record<'t1' | 't23', TermFees>;
  description: string | null;
}

export interface Catalog {
  meta: { generatedAt: string; campuses: Record<Campus, { freeHeadStartEcas: number | null }> };
  activities: CatalogActivity[];
}

export type SkipReason = 'duty' | 'internal' | 'private lesson' | 'no day/time' | 'no years' | 'package row';

const DAYS: Record<string, Weekday> = { mon: 'monday', tue: 'tuesday', wed: 'wednesday', thu: 'thursday', fri: 'friday', sat: 'saturday' };
const INTERNAL_SECTIONS = /rainy day|staff dut|for parents|leadership/i;
const INTERNAL_TITLES = /leadership|\blead\b|meeting|monitoring/i;
const PRIVATE_LESSONS = /voice, piano|private (instrument|lesson)/i;
const ERROR = /^#(N\/A|REF!|VALUE!|DIV\/0!|NAME\?|NUM!|NULL!)$/i;

export function kindOf(type: string, section: string): ProgramKind | null {
  const t = type.toLowerCase();
  const s = section.toLowerCase();
  if (t.includes('duty')) return null;
  if (t.includes('booster')) return 'booster';
  if (t.includes('extension') || s.includes('vapp') || s.includes('very able')) {
    if (s.includes('additional support') || s.includes('additonal support')) return 'aen';
    if (s.includes('english as an additional')) return 'eal';
    return 'vapp';
  }
  if (t.includes('academ')) return 'academy';
  if (t.includes('outside provider') || s.includes('outsourced')) return 'external';
  if (t.includes('fee paid')) return 'paid-headstart';
  return 'headstart';
}

/** A number from a sheet cell ("15,000" → 15000). Blank, "-" and formula errors are null. */
export function num(value: string | undefined): number | null {
  const v = (value ?? '').trim();
  if (!v || ERROR.test(v)) return null;
  const n = Number(v.replace(/,/g, ''));
  return Number.isFinite(n) ? Math.round(n) : null;
}

const toMinutes = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));

/** Days of a "Day of the Week" cell, in order, e.g. "Tue / Fri" → tuesday, friday. */
export function daysOf(day: string): Weekday[] {
  const found = [...day.matchAll(/(mon|tue|wed|thu|fri|sat)[a-z]*/gi)].map((m) => DAYS[m[1].toLowerCase()]);
  return [...new Set(found)];
}

/** Sessions from the day and time cells. Times may be written 15:30, 15.30 or 15;30. */
export function sessionsOf(day: string, time: string): Session[] {
  const times = [...time.matchAll(/(\d{1,2})[:.;](\d{2})/g)].map((m) => `${m[1].padStart(2, '0')}:${m[2]}`);
  const days = daysOf(day);
  if (times.length < 2 || !days.length) return [];
  const [start, end] = times;
  if (toMinutes(end) <= toMinutes(start)) return [];
  return days.map((d) => ({ day: d, start, end, startMinutes: toMinutes(start), endMinutes: toMinutes(end) }));
}

export function gradesOf(years: boolean[]): Grade[] {
  return GRADE_ORDER.filter((_, index) => Boolean(years[index]));
}

/** Years a title names: "Years 2 to 6" → 2..6, "Year 4 & 5" → 4, 5. Empty if none. */
export function titleYears(title: string): number[] {
  const t = title.replace(/_/g, ' ');
  const range = t.match(/Years?\s+(\d{1,2})\s*(?:-|to|–)\s*(\d{1,2})/i);
  if (range) {
    const a = Number(range[1]);
    const b = Number(range[2]);
    const out: number[] = [];
    for (let y = Math.min(a, b); y <= Math.max(a, b); y += 1) out.push(y);
    return out;
  }
  const list = t.match(/Years?\s+((?:\d{1,2}\s*(?:&|and|,)\s*)*\d{1,2})/i);
  return list ? [...list[1].matchAll(/\d{1,2}/g)].map((m) => Number(m[0])) : [];
}

export function freeAllowance(banner: string): number | null {
  const words: Record<string, number> = { one: 1, two: 2, three: 3, four: 4 };
  const m = banner.match(/\*?\s*(\d+|one|two|three|four)\s+sessions?\s+(?:are\s+)?offered/i);
  if (!m) return null;
  const v = m[1].toLowerCase();
  return /^\d+$/.test(v) ? Number(v) : words[v];
}

function capacity(value: string): [number | null, number | null] {
  const m = value.match(/^\s*(\d+)\s*-\s*(\d+)/);
  return m ? [Number(m[1]), Number(m[2])] : [null, null];
}

const fees = (cells: string[]): TermFees => ({ weeks: num(cells[0]), perSession: num(cells[1]), admin: num(cells[2]), total: num(cells[3]) });

/** Why a row is not shown to parents, or null if it is. Package rows are decided later, across rows. */
export function skipReason(row: FeedRow): SkipReason | null {
  const kind = kindOf(row.type, row.section);
  if (kind === null) return 'duty';
  if (INTERNAL_SECTIONS.test(row.section) || INTERNAL_TITLES.test(row.title) || /^eca monitoring/i.test(row.section)) return 'internal';
  if (PRIVATE_LESSONS.test(row.title) || /instrument/i.test(row.type)) return 'private lesson';
  if (!row.title || !sessionsOf(row.day, row.time).length) return 'no day/time';
  if (!row.years.some(Boolean)) return 'no years';
  return null;
}

/**
 * Codes of academy "package" rows to leave out: a row covering several days, where every one of those
 * days is also listed as a single-day row with the same title on the same campus.
 */
export function packageCodes(rows: FeedRow[]): Set<string> {
  const out = new Set<string>();
  const singleDays = new Map<string, Set<Weekday>>();
  rows.forEach((row) => {
    const days = daysOf(row.day);
    if (days.length === 1) {
      const set = singleDays.get(row.title) ?? new Set<Weekday>();
      set.add(days[0]);
      singleDays.set(row.title, set);
    }
  });
  rows.forEach((row) => {
    const days = daysOf(row.day);
    const singles = singleDays.get(row.title);
    if (days.length > 1 && singles && days.every((d) => singles.has(d))) out.add(row.code);
  });
  return out;
}

function providerOf(kind: ProgramKind, section: string, title: string): string | null {
  if (kind !== 'external') return null;
  const m = section.match(/\bwith\s+(.+?)(?:\s*[:(]|$)/i) ?? title.match(/\bwith\s+(.+?)(?:\s*[:(]|$)/i);
  return m ? m[1].trim() : null;
}

export interface ConvertResult { catalog: Catalog; skipped: Array<{ campus: Campus; row: FeedRow; reason: SkipReason }> }

export function convertFeed(feed: Feed): ConvertResult {
  if (feed.feedVersion !== FEED_VERSION) throw new Error(`Unknown ECA feed version ${feed.feedVersion}`);
  const activities: CatalogActivity[] = [];
  const skipped: ConvertResult['skipped'] = [];
  const campusMeta = {} as Catalog['meta']['campuses'];
  (['chaofah', 'cherngtalay'] as Campus[]).forEach((campus) => {
    const source = feed.campuses[campus];
    if (!source) throw new Error(`The ECA feed has no ${campus} list`);
    campusMeta[campus] = { freeHeadStartEcas: freeAllowance(source.banner) };
    const packages = packageCodes(source.rows);
    const byCode = new Map<string, CatalogActivity>();
    source.rows.forEach((row) => {
      const reason = skipReason(row) ?? (packages.has(row.code) ? 'package row' : null);
      if (reason) { skipped.push({ campus, row, reason }); return; }
      const existing = byCode.get(row.code);
      if (existing) {
        // Same activity listed again (Primary and Secondary sections): add this row's years.
        const merged = new Set([...existing.grades, ...gradesOf(row.years)]);
        existing.grades = GRADE_ORDER.filter((g) => merged.has(g));
        existing.sourceRows.push(row.row);
        return;
      }
      const kind = kindOf(row.type, row.section)!;
      const [capacityMin, capacityMax] = capacity(row.capacity);
      const terms = { t1: fees(row.t1), t23: fees(row.t23) };
      const activity: CatalogActivity = {
        key: `${campus}:${row.code}`, id: row.code, sourceRows: [row.row], campus, title: row.title,
        section: row.section, group: row.section, kind, quotaBased: kind === 'headstart' || kind === 'booster',
        feeThb: terms.t23.total ?? 0, teacher: null, location: row.location || null, capacityMin, capacityMax,
        grades: gradesOf(row.years), sessions: sessionsOf(row.day, row.time),
        offCampus: /off[- ]?campus/i.test(row.location),
        invitationOnly: /invitation only/i.test(row.section) || kind === 'vapp',
        selectable: true, dataNote: null, provider: providerOf(kind, row.section, row.title), terms,
        description: row.description || null,
      };
      byCode.set(row.code, activity);
      activities.push(activity);
    });
  });
  return { catalog: { meta: { generatedAt: feed.generatedAt, campuses: campusMeta }, activities }, skipped };
}

/** Checks a reply from the WordPress endpoint before it replaces the bundled list. */
export function isFeed(value: unknown): value is Feed {
  const f = value as Feed;
  return Boolean(f && f.feedVersion === FEED_VERSION && Array.isArray(f.campuses?.chaofah?.rows) && Array.isArray(f.campuses?.cherngtalay?.rows));
}
