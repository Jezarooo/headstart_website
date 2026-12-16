import { describe, expect, it } from 'vitest';
import type { Activity, Weekday } from '../types';
import { buildTimetable, slotOf } from './timetable';

const minutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
const act = (key: string, sessions: [Weekday, string, string][]): Activity => ({
  key, title: key, sessions: sessions.map(([day, start, end]) => ({ day, start, end, startMinutes: minutes(start), endMinutes: minutes(end) })),
} as unknown as Activity);

describe('printable timetable', () => {
  it('puts start times into the three ECA times', () => {
    const s = (start: string) => act('x', [['monday', start, '17:00']]).sessions[0];
    expect(['14:15', '14:30', '15:10'].map((t) => slotOf(s(t)))).toEqual(['early', 'early', 'early']);
    expect(slotOf(s('15:30'))).toBe('mid');
    expect(['16:10', '16:30'].map((t) => slotOf(s(t)))).toEqual(['late', 'late']);
  });

  it('always has 15 weekday rows (5 days × 3 times), empty ones included', () => {
    const rows = buildTimetable([]);
    expect(rows).toHaveLength(15);
    expect(rows.every((row) => row.entries.length === 0)).toBe(true);
    expect(rows.map((row) => row.day).filter((day, i, all) => all.indexOf(day) === i)).toEqual(['monday', 'tuesday', 'wednesday', 'thursday', 'friday']);
  });

  it('places each chosen session in its day and time, and adds Saturday rows only when used', () => {
    const rows = buildTimetable([
      act('football', [['monday', '15:30', '16:20'], ['wednesday', '15:30', '16:20']]),
      act('swim', [['tuesday', '16:30', '18:00']]),
      act('tennis', [['saturday', '09:00', '11:00']]),
    ]);
    const cell = (day: Weekday, slot: string) => rows.find((row) => row.day === day && row.slot === slot)!.entries.map((e) => e.activity.key);
    expect(cell('monday', 'mid')).toEqual(['football']);
    expect(cell('wednesday', 'mid')).toEqual(['football']);
    expect(cell('tuesday', 'late')).toEqual(['swim']);
    expect(cell('monday', 'early')).toEqual([]);
    expect(rows).toHaveLength(16);
    expect(rows[15]).toMatchObject({ day: 'saturday', slot: null });
  });
});
