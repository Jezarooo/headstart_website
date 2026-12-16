import type { Activity, Session, Weekday } from '../types';

/**
 * The printable wish list is a timetable (ECA team feedback, 11 Dec 2026): Monday to Friday, each with the
 * three ECA times, so a header row plus 15 rows. Saturday rows are added only when something is chosen then.
 *
 * The three times come from the sheet's start times: early (before 15:30, e.g. 14:15, 14:30, 15:10),
 * 15:30, and late (16:00 or later, e.g. 16:10, 16:30).
 */
export type SlotKey = 'early' | 'mid' | 'late';
export const SLOTS: SlotKey[] = ['early', 'mid', 'late'];
export const SLOT_LABEL: Record<SlotKey, string> = { early: 'Early (before 15:30)', mid: '15:30', late: 'Late (from 16:00)' };
const SCHOOL_DAYS: Weekday[] = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'];

export function slotOf(session: Session): SlotKey {
  if (session.startMinutes < 15 * 60 + 30) return 'early';
  if (session.startMinutes < 16 * 60) return 'mid';
  return 'late';
}

export interface TimetableEntry { activity: Activity; session: Session }
export interface TimetableRow { day: Weekday; slot: SlotKey | null; entries: TimetableEntry[] }

export function buildTimetable(activities: Activity[]): TimetableRow[] {
  const rows: TimetableRow[] = [];
  const byStart = (a: TimetableEntry, b: TimetableEntry) => a.session.startMinutes - b.session.startMinutes || a.activity.title.localeCompare(b.activity.title);
  for (const day of SCHOOL_DAYS) {
    for (const slot of SLOTS) {
      const entries = activities.flatMap((activity) => activity.sessions
        .filter((session) => session.day === day && slotOf(session) === slot)
        .map((session) => ({ activity, session })));
      rows.push({ day, slot, entries: entries.sort(byStart) });
    }
  }
  // Saturday has no fixed slots (mornings and 16:30): one row per chosen session, only if there are any.
  const saturday = activities.flatMap((activity) => activity.sessions
    .filter((session) => session.day === 'saturday')
    .map((session) => ({ activity, session }))).sort(byStart);
  saturday.forEach((entry) => rows.push({ day: 'saturday', slot: null, entries: [entry] }));
  return rows;
}
