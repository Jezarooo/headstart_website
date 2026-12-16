import { describe, expect, it } from 'vitest';
import type { Activity, Weekday } from './types';
import { countByDay } from './AppPlugin';

const act = (days: Weekday[]): Activity => ({ sessions: days.map((day) => ({ day, start: '15:30', end: '16:20', startMinutes: 930, endMinutes: 980 })) } as unknown as Activity);

describe('day filter counts', () => {
  it('counts each activity once per day it runs, from the list it is given', () => {
    // The app passes the list after the category / kind / search filters, so the day buttons match what shows.
    const counts = countByDay([act(['monday', 'wednesday']), act(['monday']), act(['monday', 'monday'])]);
    expect(counts.get('monday')).toBe(3);
    expect(counts.get('wednesday')).toBe(1);
    expect(counts.get('friday')).toBeUndefined();
  });
});
