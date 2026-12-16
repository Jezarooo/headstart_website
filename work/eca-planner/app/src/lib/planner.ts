import type {
  Activity,
  CategoryFilter,
  ChildProfile,
  Grade,
  ProgramKind,
  Session,
  TimeFilter,
  Weekday,
} from '../types';

export const FREE_ECA_LIMIT = 2;
export const EXTRA_HEADSTART_FEE = 5_000;

export function formatGrade(grade: Grade): string {
  if (grade === 'preschool') return 'Preschool';
  if (grade === 'early-years') return 'Early Years';
  if (grade === 'reception') return 'Reception';
  return `Year ${grade.replace('year-', '')}`;
}

export function isEligibleForChild(activity: Activity, child: ChildProfile): boolean {
  if (activity.campus !== child.campus || !activity.grades.includes(child.grade)) return false;
  if (isSpecialKind(activity.kind) && !child.specialPrograms.includes(activity.kind)) return false;
  return true;
}

export function isSpecialKind(kind: ProgramKind): kind is 'booster' | 'vapp' | 'aen' | 'eal' {
  return kind === 'booster' || kind === 'vapp' || kind === 'aen' || kind === 'eal';
}

export function sessionsOverlap(a: Session, b: Session): boolean {
  return a.day === b.day && a.startMinutes < b.endMinutes && b.startMinutes < a.endMinutes;
}

export function activitiesConflict(a: Activity, b: Activity): boolean {
  return a.sessions.some((sessionA) => b.sessions.some((sessionB) => sessionsOverlap(sessionA, sessionB)));
}

export function getConflicts(target: Activity, selected: Activity[]): Activity[] {
  return selected.filter((activity) => activity.key !== target.key && activitiesConflict(target, activity));
}

export function calculateChildPricing(selected: Activity[]) {
  const quotaActivities = selected.filter((activity) => activity.quotaBased);
  const paidActivities = selected.filter((activity) => !activity.quotaBased && activity.feeThb > 0);
  const freeCount = Math.min(FREE_ECA_LIMIT, quotaActivities.length);
  const extraCount = Math.max(0, quotaActivities.length - FREE_ECA_LIMIT);
  const extraCost = extraCount * EXTRA_HEADSTART_FEE;
  const paidCost = paidActivities.reduce((sum, activity) => sum + activity.feeThb, 0);

  return {
    freeCount,
    extraCount,
    extraCost,
    paidCost,
    total: extraCost + paidCost,
  };
}

export function getEffectivePrice(activity: Activity, selectedIds: string[]): number {
  if (!activity.quotaBased) return activity.feeThb;
  const quotaIndex = selectedIds.indexOf(activity.key);
  return quotaIndex >= FREE_ECA_LIMIT ? EXTRA_HEADSTART_FEE : 0;
}

export function activityMatchesTime(activity: Activity, filter: TimeFilter): boolean {
  if (filter === 'all') return true;
  if (filter === 'weekend') return activity.sessions.some((session) => session.day === 'saturday');
  if (filter === 'early') return activity.sessions.some((session) => session.day !== 'saturday' && session.startMinutes < 15 * 60);
  if (filter === 'standard') {
    return activity.sessions.some(
      (session) => session.day !== 'saturday' && session.startMinutes >= 15 * 60 && session.endMinutes <= 16 * 60 + 30,
    );
  }
  return activity.sessions.some((session) => session.day !== 'saturday' && session.endMinutes > 16 * 60 + 30);
}

export function activityMatchesCategory(activity: Activity, filter: CategoryFilter): boolean {
  if (filter === 'all') return true;
  if (filter === 'headstart') return activity.kind === 'headstart' || activity.kind === 'booster';
  if (filter === 'paid') return activity.kind === 'paid-headstart';
  return activity.kind === filter;
}

export function activityOccursOn(activity: Activity, day: Weekday | 'all'): boolean {
  return day === 'all' || activity.sessions.some((session) => session.day === day);
}

export function firstSessionForDay(activity: Activity, day: Weekday): Session | undefined {
  return activity.sessions.find((session) => session.day === day);
}

export function sortActivitiesForDay(activities: Activity[], day: Weekday): Activity[] {
  return [...activities].sort((a, b) => {
    const sessionA = firstSessionForDay(a, day);
    const sessionB = firstSessionForDay(b, day);
    return (sessionA?.startMinutes ?? 9_999) - (sessionB?.startMinutes ?? 9_999) || a.title.localeCompare(b.title);
  });
}
