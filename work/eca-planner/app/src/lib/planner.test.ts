import { describe, expect, it } from 'vitest';
import {
  activitiesConflict, activityMatchesCategory, activityMatchesTime, activityOccursOn,
  calculateChildPricing, getConflicts, isEligibleForChild,
} from './planner';
import type { Activity, ChildProfile, Session } from '../types';

const monday = session('monday', 15 * 60, 16 * 60);
const wednesday = session('wednesday', 15 * 60, 16 * 60);

describe('catalog filters', () => {
  const child: ChildProfile = { id: 'c', nickname: '', campus: 'chaofah', grade: 'year-3', specialPrograms: [], selectedActivityIds: [] };

  it('filters campus, grade, category, day and time', () => {
    const activity = makeActivity({ grades: ['year-3'], sessions: [monday] });
    expect(isEligibleForChild(activity, child)).toBe(true);
    expect(isEligibleForChild({ ...activity, campus: 'cherngtalay' }, child)).toBe(false);
    expect(isEligibleForChild({ ...activity, grades: ['year-4'] }, child)).toBe(false);
    expect(activityMatchesCategory(activity, 'headstart')).toBe(true);
    expect(activityMatchesTime(activity, 'standard')).toBe(true);
    expect(activityOccursOn(activity, 'monday')).toBe(true);
    expect(activityOccursOn(activity, 'tuesday')).toBe(false);
  });

  it('only exposes assigned special programmes', () => {
    const booster = makeActivity({ kind: 'booster' });
    expect(isEligibleForChild(booster, child)).toBe(false);
    expect(isEligibleForChild(booster, { ...child, specialPrograms: ['booster'] })).toBe(true);
  });
});

describe('conflicts', () => {
  it('detects ordinary and multi-day overlaps', () => {
    const multi = makeActivity({ key: 'multi', sessions: [monday, wednesday] });
    const overlapping = makeActivity({ key: 'overlap', sessions: [session('wednesday', 15 * 60 + 30, 16 * 60 + 30)] });
    const separate = makeActivity({ key: 'separate', sessions: [session('tuesday', 15 * 60, 16 * 60)] });
    expect(activitiesConflict(multi, overlapping)).toBe(true);
    expect(activitiesConflict(multi, separate)).toBe(false);
    expect(getConflicts(multi, [overlapping, separate])).toEqual([overlapping]);
  });
});

describe('pricing', () => {
  it('charges after two quota activities and adds paid programmes once', () => {
    const selected = [
      makeActivity({ key: 'one' }), makeActivity({ key: 'two' }), makeActivity({ key: 'three' }),
      makeActivity({ key: 'paid', kind: 'academy', quotaBased: false, feeThb: 12_000, sessions: [monday, wednesday] }),
    ];
    expect(calculateChildPricing(selected)).toEqual({ freeCount: 2, extraCount: 1, extraCost: 5_000, paidCost: 12_000, total: 17_000 });
  });

  it('counts boosters in quota and excludes EAL from it', () => {
    const selected = [makeActivity({ kind: 'booster' }), makeActivity({ key: 'eal', kind: 'eal', quotaBased: false })];
    expect(calculateChildPricing(selected).freeCount).toBe(1);
    expect(calculateChildPricing(selected).total).toBe(0);
  });
});

function session(day: Session['day'], startMinutes: number, endMinutes: number): Session {
  const time = (minutes: number) => `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
  return { day, start: time(startMinutes), end: time(endMinutes), startMinutes, endMinutes };
}

function makeActivity(overrides: Partial<Activity> = {}): Activity {
  return {
    key: 'activity', id: 'activity', sourceRow: 1, campus: 'chaofah', title: 'Art', section: '', group: '',
    kind: 'headstart', quotaBased: true, feeThb: 0, teacher: null, location: null, capacityMin: null,
    capacityMax: null, grades: ['year-3'], sessions: [monday], offCampus: false, invitationOnly: false,
    selectable: true, dataNote: null, ...overrides,
  };
}
