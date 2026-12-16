import { beforeEach, describe, expect, it, vi } from 'vitest';
import { clearState, detectLocale, LEGACY_STORAGE_KEY, loadState, saveState, STORAGE_KEY, V1_STORAGE_KEY } from './storage';
import type { PlannerState } from '../types';

beforeEach(() => localStorage.clear());

describe('local planner state', () => {
  it('detects supported browser locales and falls back to English', () => {
    expect(detectLocale('de-DE')).toBe('de');
    expect(detectLocale('es-MX')).toBe('es');
    expect(detectLocale('ja-JP')).toBe('en');
  });

  it('restores, saves and clears versioned local state', () => {
    const state: PlannerState = {
      version: 2, locale: 'ru', activeChildId: null, children: [], catalogRevision: 'current', announcementRevisionSeen: 'current',
    };
    saveState(state);
    expect(loadState('current', 'previous')).toEqual(state);
    clearState('current');
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it('migrates v1 state, preserves selections and marks the previous catalogue revision', () => {
    localStorage.setItem(V1_STORAGE_KEY, JSON.stringify({
      version: 1,
      locale: 'es', children: [{ id: 'kid', campus: 'chaofah', grade: 'year-2', nickname: 'L', selectedActivityIds: ['a'] }],
    }));
    const state = loadState('current', 'previous');
    expect(state.version).toBe(2);
    expect(state.activeChildId).toBe('kid');
    expect(state.children[0].specialPrograms).toEqual([]);
    expect(state.children[0].selectedActivityIds).toEqual(['a']);
    expect(state.catalogRevision).toBe('previous');
    expect(state.announcementRevisionSeen).toBe('previous');
  });

  it('repairs an unversioned legacy record', () => {
    localStorage.setItem(LEGACY_STORAGE_KEY, JSON.stringify({
      locale: 'es', children: [{ id: 'kid', campus: 'chaofah', grade: 'year-2', nickname: 'L' }],
    }));
    expect(loadState('current', 'previous').children[0].selectedActivityIds).toEqual([]);
  });

  it('recovers from corrupted data', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    localStorage.setItem(STORAGE_KEY, '{bad json');
    expect(loadState().children).toEqual([]);
    warn.mockRestore();
  });
});
