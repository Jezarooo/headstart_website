import { describe, expect, it } from 'vitest';
import snapshot from '../data/feed-snapshot.json';
import type { Feed, FeedRow } from './feed';
import { checkFeed, PROBLEMS, toCsv } from './sheetCheck';

const tick = (...years: number[]) => Array.from({ length: 16 }, (_, i) => years.includes(i - 2));
const row = (patch: Partial<FeedRow>): FeedRow => ({
  row: 10, code: 'AAAA0000', title: 'Test Club: Years 1 to 3', section: 'HeadStart ECAs: Primary Clubs', day: 'Monday', time: '15:30 - 16:20',
  location: '', capacity: '5 - 12', type: 'HeadStart ECAs', t1: ['', '', '', ''], t23: ['18', '0', '0', '0'], years: tick(1, 2, 3), description: '', ...patch,
});
const feedOf = (rows: FeedRow[]): Feed => ({ feedVersion: 1, generatedAt: '', campuses: { chaofah: { banner: '', rows }, cherngtalay: { banner: '', rows: [] } } });
const problems = (rows: FeedRow[]) => checkFeed(feedOf(rows)).map((f) => `${f.row} ${f.problem}`);

describe('ECA sheet data check', () => {
  it('finds nothing wrong with a well-formed row', () => {
    expect(problems([row({})])).toEqual([]);
  });

  it('compares year ticks with the title both ways, after merging rows with the same code', () => {
    // U11 basketball as it was on 11 Dec: title Years 6 to 8, Year 6 not ticked, Years 9 to 13 ticked.
    const u11 = row({ title: 'Basketball Academy_U11: Years 6 to 8', type: 'Academies', years: tick(7, 8, 9, 10, 11, 12, 13) });
    const [f] = checkFeed(feedOf([u11]));
    expect(f.problem).toBe("Year ticks don't match title");
    expect(f.details).toBe('Title says Years 6 to 8; not ticked: 6; ticked but not in title: 9, 10, 11, 12, 13.');
    // Primary row ticks 5-6, Secondary row ticks 7-8, title says 5 to 8: fine once merged.
    expect(problems([row({ row: 47, title: 'Rockband: Years 5 to 8', years: tick(5, 6) }), row({ row: 153, title: 'Rockband: Years 5 to 8', years: tick(7, 8) })])).toEqual([]);
  });

  it('flags merged rows whose details differ', () => {
    const out = problems([row({ row: 20, t23: ['10', '0', '0', '15,000'] }), row({ row: 90, t23: ['10', '0', '0', '10,000'] })]);
    expect(out).toEqual(['20 Primary and Secondary rows differ', '90 Primary and Secondary rows differ']);
  });

  it('flags times, days, group sizes and fees the website reads badly', () => {
    expect(problems([row({ time: '16;30 - 18:00' })])).toEqual(['10 Time not in the usual format']);
    expect(problems([row({ time: '16:30 - 15:00' })])).toEqual(['10 Time not in the usual format']);
    expect(problems([row({ day: 'Monday / Someday' })])).toEqual(['10 Day not readable']);
    expect(problems([row({ time: '' })])).toEqual(['10 No day or time']);
    expect(problems([row({ capacity: 'tbc' })])).toEqual(['10 Group size not readable']);
    expect(checkFeed(feedOf([row({ t23: ['18', '#N/A', '0', '#N/A'] })]))[0].details).toBe('T2&3 fee per session, T2&3 total show a formula error (e.g. #N/A).');
    // Term 1 is over and not shown on the website, so its errors aren't listed.
    expect(problems([row({ t1: ['#VALUE!', '0', '0', '#VALUE!'] })])).toEqual([]);
  });

  it('flags codes, types, missing names and missing years', () => {
    expect(problems([row({ code: 'abc' })])).toEqual(['10 Unusual Unique Code']);
    expect(problems([row({ type: '' })])).toEqual(['10 Unusual Type']);
    expect(problems([row({ title: '' })])).toEqual(['10 Code with no activity']);
    expect(problems([row({ years: tick() })])).toEqual(['10 No years ticked']);
  });

  it('flags academy package rows and the same activity under two codes', () => {
    const academy = { title: 'Basketball Academy_U11: Years 6 to 8', type: 'Academies', years: tick(6, 7, 8) };
    const out = problems([
      row({ ...academy, row: 30, code: 'E4B6912D', day: 'Tue / Fri' }),
      row({ ...academy, row: 31, code: 'B8D2056E', day: 'Tuesday' }),
      row({ ...academy, row: 32, code: '19F7C3A8', day: 'Friday' }),
    ]);
    expect(out).toEqual(['30 Combined row repeats single rows']);
    expect(problems([row({ row: 37, code: 'AAAA0001', title: 'HeadStart Choir' , years: tick(3) }), row({ row: 146, code: 'BBBB0002', title: 'HeadStart Choir', years: tick(3) })]))
      .toEqual(['37 Same activity under two codes', '146 Same activity under two codes']);
  });

  it('leaves out duty, internal and private-lesson rows', () => {
    expect(problems([row({ type: 'Duty', time: '' }), row({ section: 'Staff Duties', time: '' }), row({ title: 'Voice, Piano, Drums: private lessons', type: '', time: 'by arrangement' })])).toEqual([]);
  });

  it('runs on the bundled copy of the sheet and writes CSV', () => {
    const findings = checkFeed(snapshot as unknown as Feed);
    expect(findings.length).toBeGreaterThan(20);
    expect(findings.every((f) => (PROBLEMS as readonly string[]).includes(f.problem))).toBe(true);
    expect(findings.some((f) => f.problem === 'Time not in the usual format' && f.details.includes('16;30'))).toBe(true);
    expect(toCsv(findings.slice(0, 1)).split('\n')[0]).toBe('"Campus","Row","Unique Code","Programme","Problem","Details"');
  });
});
