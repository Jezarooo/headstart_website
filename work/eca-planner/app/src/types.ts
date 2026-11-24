export const primaryLocales = ['en', 'ru', 'zh', 'fr', 'th', 'es', 'de'] as const;
export const otherWorldLocales = ['tlh', 'qya', 'pirate', 'la', 'hv'] as const;
export const locales = [...primaryLocales, ...otherWorldLocales] as const;
export type Locale = (typeof locales)[number];

export const campuses = ['chaofah', 'cherngtalay'] as const;
export type Campus = (typeof campuses)[number];

export const grades = [
  'preschool',
  'early-years',
  'reception',
  'year-1',
  'year-2',
  'year-3',
  'year-4',
  'year-5',
  'year-6',
  'year-7',
  'year-8',
  'year-9',
  'year-10',
  'year-11',
  'year-12',
  'year-13',
] as const;
export type Grade = (typeof grades)[number];

export const weekdays = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'] as const;
export type Weekday = (typeof weekdays)[number];

export const programKinds = [
  'headstart',
  'paid-headstart',
  'external',
  'academy',
  'booster',
  'vapp',
  'aen',
  'eal',
] as const;
export type ProgramKind = (typeof programKinds)[number];
export type SpecialProgram = Extract<ProgramKind, 'booster' | 'vapp' | 'aen' | 'eal'>;

export interface Session {
  day: Weekday;
  start: string;
  end: string;
  startMinutes: number;
  endMinutes: number;
}

export interface Activity {
  key: string;
  id: string;
  sourceRow: number;
  campus: Campus;
  title: string;
  section: string;
  group: string;
  kind: ProgramKind;
  quotaBased: boolean;
  feeThb: number;
  teacher: string | null;
  location: string | null;
  capacityMin: number | null;
  capacityMax: number | null;
  grades: Grade[];
  sessions: Session[];
  offCampus: boolean;
  invitationOnly: boolean;
  selectable: boolean;
  dataNote: string | null;
}

export type CatalogMaterialField = 'title' | 'kind' | 'quotaBased' | 'feeThb' | 'sessions' | 'grades' | 'selectable';

export interface CatalogFieldChange {
  from: unknown;
  to: unknown;
}

export interface CatalogChange {
  key: string;
  campus: Campus;
  title: string;
  type: 'added' | 'restored' | 'retired' | 'changed';
  fields: Partial<Record<CatalogMaterialField, CatalogFieldChange>>;
}

export interface CatalogChangeSet {
  fromRevision: string;
  toRevision: string;
  generatedAt: string;
  changes: CatalogChange[];
}

export interface RetiredActivity {
  activity: Activity;
  retiredAt: string;
  retiredRevision: string;
  reason: 'removed' | 'invalid-source';
}

export interface CatalogChangeSummary {
  added: number;
  restored: number;
  retired: number;
  changed: number;
  scheduleChanges: number;
  feeChanges: number;
  gradeChanges: number;
}

export interface CatalogSnapshot {
  revision: string;
  previousRevision: string | null;
  changeSummary: CatalogChangeSummary;
  retiredActivities: RetiredActivity[];
  changeHistory: CatalogChangeSet[];
  meta: {
    academicYear: string;
    term: string;
    generatedAt: string;
    sources: Array<{ campus: Campus; spreadsheetId: string; sheetName: string; url: string }>;
    sourceRows: Record<Campus, number>;
  };
  activities: Activity[];
}

export interface ChildProfile {
  id: string;
  nickname: string;
  campus: Campus;
  grade: Grade;
  specialPrograms: SpecialProgram[];
  selectedActivityIds: string[];
}

export interface PlannerState {
  version: 2;
  locale: Locale;
  children: ChildProfile[];
  activeChildId: string | null;
  catalogRevision: string;
  announcementRevisionSeen: string;
}

export type TimeFilter = 'all' | 'early' | 'standard' | 'extended' | 'weekend';
export type CategoryFilter = 'all' | 'headstart' | 'paid' | 'external' | 'academy';
