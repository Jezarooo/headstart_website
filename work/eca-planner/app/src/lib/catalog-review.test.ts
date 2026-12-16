import { describe, expect, it } from 'vitest';
import type { Activity, CatalogSnapshot, ChildProfile, RetiredActivity } from '../types';
import { buildReviewIssues, getActiveSelections, getMaterialChangesSince } from './catalog-review';

const child: ChildProfile = {
  id: 'kid', nickname: 'Kira', campus: 'chaofah', grade: 'year-3', specialPrograms: [], selectedActivityIds: [],
};

function makeActivity(key: string, overrides: Partial<Activity> = {}): Activity {
  return {
    key, id: key, sourceRow: 1, campus: 'chaofah', title: key, section: 'HeadStart ECAs', group: '',
    kind: 'headstart', quotaBased: true, feeThb: 0, teacher: null, location: 'Room', capacityMin: 5, capacityMax: 12,
    grades: ['year-3'], sessions: [{ day: 'monday', start: '15:30', end: '16:20', startMinutes: 930, endMinutes: 980 }],
    offCampus: false, invitationOnly: false, selectable: true, dataNote: null, ...overrides,
  };
}

describe('catalogue review', () => {
  it('finds material changes after the stored revision', () => {
    const catalog = {
      revision: 'new',
      changeHistory: [{
        fromRevision: 'old', toRevision: 'new', generatedAt: 'now', changes: [{
          key: 'a', campus: 'chaofah', title: 'A', type: 'changed', fields: { feeThb: { from: 5_000, to: 6_000 } },
        }],
      }],
    } as CatalogSnapshot;
    expect(getMaterialChangesSince(catalog, 'old').get('a')?.fields.feeThb).toEqual({ from: 5_000, to: 6_000 });
    expect(getMaterialChangesSince(catalog, 'new').size).toBe(0);
  });

  it('excludes unavailable and ineligible selections from active pricing inputs', () => {
    const active = makeActivity('active');
    const unavailable = makeActivity('unavailable', { selectable: false });
    const ineligible = makeActivity('ineligible', { grades: ['year-4'] });
    const profile = { ...child, selectedActivityIds: ['active', 'unavailable', 'ineligible', 'missing'] };
    const map = new Map([active, unavailable, ineligible].map((activity) => [activity.key, activity]));
    expect(getActiveSelections(profile, map).map((activity) => activity.key)).toEqual(['active']);
  });

  it('reports retired choices, changed schedules and conflicts without dropping IDs', () => {
    const first = makeActivity('first');
    const second = makeActivity('second');
    const retired: RetiredActivity = { activity: makeActivity('retired'), retiredAt: 'now', retiredRevision: 'new', reason: 'removed' };
    const profile = { ...child, selectedActivityIds: ['first', 'second', 'retired'] };
    const changes = new Map([['first', {
      key: 'first', campus: 'chaofah' as const, title: 'first', type: 'changed' as const,
      fields: { sessions: { from: [], to: first.sessions } },
    }]]);
    const issues = buildReviewIssues(
      profile,
      new Map([[first.key, first], [second.key, second]]),
      new Map([[retired.activity.key, retired]]),
      changes,
    );
    expect(issues.map((issue) => issue.type)).toEqual(expect.arrayContaining(['changed', 'conflict', 'retired']));
    expect(profile.selectedActivityIds).toEqual(['first', 'second', 'retired']);
  });

  it('does not label a pre-existing overlap as a new conflict', () => {
    const first = makeActivity('first');
    const second = makeActivity('second');
    const profile = { ...child, selectedActivityIds: ['first', 'second'] };
    const changes = new Map([['first', {
      key: 'first', campus: 'chaofah' as const, title: 'first', type: 'changed' as const,
      fields: { feeThb: { from: 0, to: 5_000 } },
    }]]);
    const issues = buildReviewIssues(
      profile,
      new Map([[first.key, first], [second.key, second]]),
      new Map(),
      changes,
    );
    expect(issues.some((issue) => issue.type === 'conflict')).toBe(false);
  });

  it('keeps a restored VAPP choice and explains its changed programme type', () => {
    const restored = makeActivity('restored', { kind: 'vapp', quotaBased: false });
    const profile = { ...child, specialPrograms: ['vapp' as const], selectedActivityIds: ['restored'] };
    const changes = new Map([['restored', {
      key: 'restored', campus: 'chaofah' as const, title: 'restored', type: 'restored' as const,
      fields: {
        title: { from: 'Drama Club', to: 'Drama VAPP' },
        kind: { from: 'headstart', to: 'vapp' },
        quotaBased: { from: true, to: false },
      },
    }]]);
    const issues = buildReviewIssues(profile, new Map([[restored.key, restored]]), new Map(), changes);
    expect(getActiveSelections(profile, new Map([[restored.key, restored]]))).toEqual([restored]);
    expect(issues).toEqual(expect.arrayContaining([
      expect.objectContaining({ type: 'restored', reason: 'restoredActivity', details: expect.arrayContaining(['programTypeChanged']) }),
    ]));
  });

  it('retains but excludes a restored VAPP choice when the child is not assigned VAPP', () => {
    const restored = makeActivity('restored', { kind: 'vapp', quotaBased: false });
    const profile = { ...child, selectedActivityIds: ['restored'] };
    const changes = new Map([['restored', {
      key: 'restored', campus: 'chaofah' as const, title: 'restored', type: 'restored' as const,
      fields: { kind: { from: 'headstart', to: 'vapp' } },
    }]]);
    const activities = new Map([[restored.key, restored]]);
    const issues = buildReviewIssues(profile, activities, new Map(), changes);
    expect(getActiveSelections(profile, activities)).toEqual([]);
    expect(issues[0]).toEqual(expect.objectContaining({ type: 'restored', removable: true }));
    expect(issues[0].details).toContain('noLongerEligible');
    expect(profile.selectedActivityIds).toEqual(['restored']);
  });
});
