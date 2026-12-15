import { describe, expect, it } from 'vitest';
import snapshot from '../data/feed-snapshot.json';
import { convertFeed, isFeed, num, packageCodes, sessionsOf, skipReason, titleYears, type Feed, type FeedRow } from './feed';

const feed = snapshot as unknown as Feed;
const { catalog, skipped } = convertFeed(feed);
const find = (key: string) => catalog.activities.find((a) => a.key === key);
const row = (patch: Partial<FeedRow>): FeedRow => ({
  row: 1, code: 'AAAA0000', title: 'Test: Years 1 to 3', section: 'HeadStart ECAs: Primary Clubs', day: 'Monday', time: '15:30 - 16:20',
  location: '', capacity: '5 - 12', type: 'HeadStart ECAs', t1: ['', '', '', ''], t23: ['18', '0', '0', '0'],
  years: [false, false, false, true, true, true, ...Array(10).fill(false)], description: '', ...patch,
});

describe('ECA sheet feed', () => {
  it('reads the bundled copy of the sheet', () => {
    expect(isFeed(feed)).toBe(true);
    expect(catalog.activities.length).toBeGreaterThan(500);
    expect(catalog.meta.campuses.chaofah.freeHeadStartEcas).toBe(3);
    expect(catalog.meta.campuses.cherngtalay.freeHeadStartEcas).toBe(2);
  });

  it('merges the Primary and Secondary rows of one activity and keeps all their years', () => {
    // Rockband Workshop: row 47 ticks Years 5 and 6, row 153 ticks Years 7 and 8 (same code).
    const rockband = find('chaofah:FAD35490')!;
    expect(rockband.grades).toEqual(['year-5', 'year-6', 'year-7', 'year-8']);
    expect(rockband.sourceRows).toHaveLength(2);
    expect(catalog.activities.filter((a) => a.key === 'chaofah:FAD35490')).toHaveLength(1);
  });

  it('reads times written with a full stop or a semicolon', () => {
    expect(sessionsOf('Thursday', '16;30 - 18:00')[0]).toMatchObject({ day: 'thursday', start: '16:30', end: '18:00' });
    expect(sessionsOf('Tue / Fri', '15.30 - 16.20').map((s) => s.day)).toEqual(['tuesday', 'friday']);
    expect(sessionsOf('Monday', '30 mins')).toEqual([]);
    // Swim Academy Gold, Thursday (typed "16;30" in the sheet) now appears.
    expect(find('chaofah:2E8C03AF')?.sessions[0].start).toBe('16:30');
  });

  it('leaves out private lessons, rows with no time, and rows with no years', () => {
    expect(skipped.find((s) => s.row.code === '054ACDE6')?.reason).toBe('private lesson');
    expect(skipReason(row({ time: '' }))).toBe('no day/time');
    expect(skipReason(row({ years: Array(16).fill(false) }))).toBe('no years');
    expect(skipReason(row({ type: 'Duty' }))).toBe('duty');
    expect(skipReason(row({}))).toBeNull();
  });

  it('leaves out an academy package row when each of its days is listed on its own', () => {
    // Basketball U11: "Tue / Fri" package (E4B6912D) next to Tuesday and Friday rows.
    expect(find('chaofah:E4B6912D')).toBeUndefined();
    expect(find('chaofah:B8D2056E')?.sessions[0].day).toBe('tuesday');
    expect(find('chaofah:19F7C3A8')?.sessions[0].day).toBe('friday');
    // A multi-day row with no single-day rows stays.
    expect(packageCodes([row({ code: 'P', day: 'Tue / Fri' }), row({ code: 'T', day: 'Tuesday' })]).size).toBe(0);
  });

  it('shows unreadable fees as unknown, never a guess', () => {
    expect(num('#N/A')).toBeNull();
    expect(num('-')).toBeNull();
    expect(num('15,000')).toBe(15000);
    const { catalog: c } = convertFeed({ ...feed, campuses: { ...feed.campuses, chaofah: { banner: '', rows: [row({ t23: ['#N/A', '0', '0', '#N/A'] })] } } });
    expect(c.activities.find((a) => a.campus === 'chaofah')?.terms.t23.total).toBeNull();
  });

  it('marks academies so the browser can hide them until the academy box is ticked', () => {
    expect(find('chaofah:B8D2056E')?.kind).toBe('academy');
  });

  it('refuses a feed it does not understand', () => {
    expect(isFeed({ feedVersion: 2, campuses: {} })).toBe(false);
    expect(() => convertFeed({ ...feed, feedVersion: 2 })).toThrow();
  });

  it('reads the years a title names (used by the data check)', () => {
    expect(titleYears('Basketball Academy_U11: Years 6 to 8')).toEqual([6, 7, 8]);
    expect(titleYears('Additional Support: Year 4 & 5')).toEqual([4, 5]);
    expect(titleYears('Swim Academy_Gold Level')).toEqual([]);
  });
});
