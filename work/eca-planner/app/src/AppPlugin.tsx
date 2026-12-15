import type React from 'react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle, ArrowLeftRight, ChevronLeft, ChevronRight, SlidersHorizontal, Building2, CalendarDays, Check, ChevronDown, ClipboardList, Clock, ExternalLink, FlaskConical, GraduationCap, Info, Languages, MapPin, Music, Palette,
  Plus, Printer, Puzzle, Search, Trophy, Users, X, type LucideIcon,
} from 'lucide-react';
import feedSnapshot from './data/feed-snapshot.json';
import { convertFeed, isFeed, type Feed } from './lib/feed';
import { activitiesConflict, formatGrade, isSpecialKind } from './lib/planner';
import { buildTimetable, SLOT_LABEL } from './lib/timetable';
import { grades, weekdays, type Activity, type Campus, type CatalogSnapshot, type Grade, type Weekday } from './types';
import './v5.css';

type BrowserCatalog = Pick<CatalogSnapshot, 'activities'> & { meta: { generatedAt: string; campuses?: Record<string, { freeHeadStartEcas: number | null }> } };
// The list starts as the copy bundled with the plugin and is replaced by the live sheet when WordPress has it
// (Settings → ECA Catalog Browser). Both go through the same converter (lib/feed.ts).
let catalog: BrowserCatalog = convertFeed(feedSnapshot as unknown as Feed).catalog as unknown as BrowserCatalog;
let activitiesByKey = new Map(catalog.activities.map((activity) => [activity.key, activity]));
function useCatalog() {
  const [info, setInfo] = useState({ version: 0, generatedAt: catalog.meta.generatedAt, stale: false });
  useEffect(() => {
    const url = document.getElementById('hs-eca-planner')?.dataset.feed;
    if (!url) return;
    const controller = new AbortController();
    fetch(url, { signal: controller.signal, credentials: 'omit' })
      .then((response) => (response.ok ? response.json() : null))
      .then((body: { fetchedAt?: string; stale?: boolean; data?: unknown } | null) => {
        if (!body || !isFeed(body.data)) return;
        const next = convertFeed(body.data).catalog as unknown as BrowserCatalog;
        if (!next.activities.length) return;
        catalog = next;
        activitiesByKey = new Map(catalog.activities.map((activity) => [activity.key, activity]));
        setInfo((current) => ({ version: current.version + 1, generatedAt: catalog.meta.generatedAt, stale: Boolean(body.stale) }));
      })
      .catch(() => { /* keep the bundled list */ });
    return () => controller.abort();
  }, []);
  return info;
}

// ---- v4: data from the ECA master sheet (both terms, campus allowances, descriptions) ----
type TermKey = 't1' | 't23';
const TERM_LABEL: Record<TermKey, string> = { t1: 'Term 1', t23: 'Terms 2 & 3' };
interface TermFees { weeks: number | null; perSession: number | null; admin: number | null; total: number | null }
type HofActivity = Activity & { terms?: Record<TermKey, TermFees>; provider?: string | null; description?: string | null; status?: string };
// Fee for each HeadStart ECA beyond the free allowance. It is NOT in the master sheet: values below are from the
// school's earlier published sheets and must be confirmed with the ECA team. null shows as "TBC".
const EXTRA_FEE: Record<Campus, Record<TermKey, number | null>> = {
  chaofah: { t1: null, t23: 6750 },
  cherngtalay: { t1: 5000, t23: null },
};
// The one term the browser shows. The term switch was removed (ECA team feedback, 11 Dec 2026): change it here
// when the next term's list goes up. Fees, session counts and totals all follow it.
const CURRENT_TERM: TermKey = 't23';
const TERM: TermKey = CURRENT_TERM;
const hof = (activity: Activity) => activity as HofActivity;
const freeFor = (campus: Campus) => catalog.meta.campuses?.[campus]?.freeHeadStartEcas ?? 2;
const termFees = (activity: Activity) => hof(activity).terms?.[TERM];
const termFee = (activity: Activity) => termFees(activity)?.total ?? 0;
const PARENT_PORTAL = 'https://headstartphuket.com/en/parent-portal';
const ECA_RULES = 'https://headstartphuket.com/downloads/2929';
const STORAGE_KEY = 'hs-eca-planner:plan-v1';

type Interest = 'sport' | 'performing' | 'art' | 'stem' | 'languages' | 'academic' | 'clubs';
const INTERESTS: Array<{ id: Interest; label: string }> = [
  { id: 'sport', label: 'Sport' },
  { id: 'performing', label: 'Music, dance & drama' },
  { id: 'art', label: 'Art & making' },
  { id: 'stem', label: 'STEM & thinking' },
  { id: 'languages', label: 'Languages & stories' },
  { id: 'clubs', label: 'Clubs & play' },
  { id: 'academic', label: 'Academic support' },
];
// Draft categories guessed from titles. The real build should read a "Category" column staff add to the sheet.
const INTEREST_RULES: Array<[Interest, RegExp]> = [
  ['academic', /booster|vapp|exam|igcse|a level|as level|additional support|\beal\b|\besl\b|ielts|eap|pisac/i],
  ['performing', /dance|drama|lamda|capa|choir|music|guitar|ukulele|band|theatre|debating/i],
  ['sport', /swim|football|basketball|tennis|badminton|rugby|running|volleyball|judo|taekwondo|jiu|mma|kart|gymnast|dynamic k|acti-fun|striking|catch and receive|\bpe\b|sport|pilates|yoga|playground games|martial/i],
  ['stem', /science|coding|robot|computing|computer|\bit\b|ict|engineering|logic|chess|maths|brain play|mind craft|cyber|lego|construction|product design|design & technology|\bdt\b|enterprise|business|economics|medicine/i],
  ['languages', /thai|mandarin|french|russian|chinese|book club|story|phonics|english|around the world|global/i],
  ['art', /\bart\b|craft|sewing|drawing|photograph|crochet|jewel|colouring|food lab|wiggle|sustainable/i],
];
const interestCache = new Map<string, Interest>();
function interestOf(activity: Activity): Interest {
  const cached = interestCache.get(activity.key);
  if (cached) return cached;
  const text = `${activity.title} ${activity.section}`;
  const found = INTEREST_RULES.find(([, rule]) => rule.test(text))?.[0] ?? 'clubs';
  interestCache.set(activity.key, found);
  return found;
}
const INTEREST_ICONS: Record<Interest, LucideIcon> = {
  sport: Trophy, performing: Music, art: Palette, stem: FlaskConical, languages: Languages, clubs: Puzzle, academic: GraduationCap,
};

function StepHeading({ n, id, title, hint }: { n: number; id?: string; title: string; hint: string }) {
  return (
    <div className="v3-step-heading">
      <span className="v3-num" aria-hidden="true">{n}</span>
      <div>
        <h3 id={id}><span className="sr-only">Step {n}: </span>{title}</h3>
        <p>{hint}</p>
      </div>
    </div>
  );
}

// Draft wording (11 Dec 2026), pending Jeremy's OK. Was: 'Some pupils are offered a place on a school-assigned programme: Boosters (extra academic support), VAPP (Very Able Pupil Programmes), AEN (additional educational support) or EAL (English as an Additional Language). The school contacts families directly about these places. Only tick this if your child has been offered one.'
// Draft wording (15 Dec 2026), pending Jeremy's OK.
const ACADEMY_HELP = 'HeadStart Academies (football, basketball, swimming and others) are for pupils enrolled in an Academy. Tick this only if your child is enrolled, and the Academy sessions for their year group will appear in the list.';
const ASSIGNED_HELP = 'Some ECAs are only open to pupils the school invites: Boosters (extra academic support), VAPP (Very Able Pupil Programmes), AEN (additional educational needs support) and EAL (English as an Additional Language). The school contacts families directly about these. Tick this only if your child has been offered a place, and those ECAs will appear in the list.';

function InfoTip({ id, text }: { id: string; text: string }) {
  return (
    <span className="v3-tip">
      <button type="button" className="v3-tip-btn" aria-describedby={id} aria-label="What does this mean?" onClick={(event) => event.stopPropagation()}>
        <Info size={14} aria-hidden="true" />
      </button>
      <span role="tooltip" id={id} className="v3-tip-text">{text}</span>
    </span>
  );
}

const interestLabel = (id: Interest) => INTERESTS.find((item) => item.id === id)!.label;

function cleanTitle(title: string): { main: string; detail: string } {
  const tidy = title.replace(/_/g, ' ').replace(/：/g, ':').replace(/\s+/g, ' ').trim();
  const [main, ...rest] = tidy.split(':');
  return { main: main.trim(), detail: rest.join(':').trim() };
}

const DAY_LABEL: Record<Weekday, string> = {
  monday: 'Monday', tuesday: 'Tuesday', wednesday: 'Wednesday', thursday: 'Thursday', friday: 'Friday', saturday: 'Saturday',
};
const DAY_SHORT: Record<Weekday, string> = {
  monday: 'Mon', tuesday: 'Tue', wednesday: 'Wed', thursday: 'Thu', friday: 'Fri', saturday: 'Sat',
};
const CAMPUS_LABEL: Record<Campus, string> = { chaofah: 'Chaofah City', cherngtalay: 'Cherngtalay' };
const thb = (value: number) => `${value.toLocaleString('en-GB')} THB`;

type CostFilter = 'all' | 'included' | 'paid';
// Each child keeps their own filter choices: siblings rarely enjoy the same things.
interface Child { id: string; name: string; campus: Campus; grade: Grade; selected: string[]; showAssigned: boolean; showAcademy?: boolean; interests?: Interest[]; days?: Weekday[]; cost?: CostFilter }
interface State { children: Child[]; activeId: string; term?: TermKey; setupDone?: boolean }

const newId = () => globalThis.crypto?.randomUUID?.() ?? `c-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
const newChild = (campus: Campus = 'chaofah', grade: Grade = 'year-3'): Child => ({ id: newId(), name: '', campus, grade, selected: [], showAssigned: false });

function loadState(): State {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as State;
      if (parsed.children?.length) return parsed;
    }
  } catch { /* fall through */ }
  const child = newChild();
  return { children: [child], activeId: child.id };
}

function priceFor(activity: Activity, selectedKeys: string[]): number | null {
  if (!activity.quotaBased) return termFee(activity);
  const quota = selectedKeys.map((key) => activitiesByKey.get(key)).filter((item): item is Activity => Boolean(item && item.quotaBased)).map((item) => item.key);
  const index = quota.indexOf(activity.key);
  return index >= 0 && index < freeFor(activity.campus) ? 0 : EXTRA_FEE[activity.campus][TERM];
}
function pricingFor(items: Activity[], campus: Campus) {
  const free = freeFor(campus);
  const quota = items.filter((item) => item.quotaBased);
  const freeCount = Math.min(free, quota.length);
  const extraCount = Math.max(0, quota.length - free);
  const extraFee = EXTRA_FEE[campus][TERM];
  const extraCost = extraCount === 0 ? 0 : extraFee === null ? null : extraCount * extraFee;
  const paidCost = items.filter((item) => !item.quotaBased).reduce((sum, item) => sum + termFee(item), 0);
  return { free, freeCount, extraCount, extraCost, paidCost, total: paidCost + (extraCost ?? 0), extraUnknown: extraCost === null };
}
const priceLabel = (value: number | null) => (value === null ? 'Extra · TBC' : value === 0 ? 'Included' : thb(value));

const childLabel = (child: Child, index: number) => {
  const name = child.name.trim();
  return name ? name.charAt(0).toUpperCase() + name.slice(1) : `Child ${index + 1}`;
};

// Phone layout: step by step (Who, Filters, Activities, Your week).
const MOBILE_MODE = 3 as 1 | 2 | 3;

/** A container on <body> for bottom sheets, so they sit above the site's fixed header (the planner itself is inside a Divi section). */
function usePortal() {
  const [el] = useState(() => {
    if (typeof document === 'undefined') return null;
    let node = document.getElementById('hs-eca-planner-portal');
    if (!node) { node = document.createElement('div'); node.id = 'hs-eca-planner-portal'; document.body.appendChild(node); }
    return node;
  });
  return el;
}

function useIsMobile(query = '(max-width: 760px)') {
  const [match, setMatch] = useState(() => typeof window !== 'undefined' && window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const onChange = () => setMatch(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [query]);
  return match;
}

/** How many activities run on each weekday (an activity on two days counts once for each). */
export function countByDay(activities: Activity[]): Map<Weekday, number> {
  const counts = new Map<Weekday, number>();
  activities.forEach((activity) => new Set(activity.sessions.map((session) => session.day)).forEach((day) => counts.set(day, (counts.get(day) ?? 0) + 1)));
  return counts;
}

export default function AppPlugin() {
  const catalogInfo = useCatalog();
  const [state, setState] = useState<State>(loadState);
  const term: TermKey = CURRENT_TERM;
  const [search, setSearch] = useState('');
  const [hideClashes, setHideClashes] = useState(false);
  const [view, setView] = useState<'browse' | 'checklist'>('browse');
  const [weekOpen, setWeekOpen] = useState(false);
  const isMobile = useIsMobile();
  const portal = usePortal();
  const inPortal = (node: React.ReactNode) => (node && portal ? createPortal(<div className={`v2 v5m more-${MORE_STYLE}`}>{node}</div>, portal) : node);
  const [editWho, setEditWho] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [mDay, setMDay] = useState<Weekday | null>(null);
  const [step, setStep] = useState(1);
  const [swapTarget, setSwapTarget] = useState<Activity | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);
  const touchX = useRef<number | null>(null);
  const sheetY = useRef<number | null>(null);
  useEffect(() => {
    if (isMobile && MOBILE_MODE === 3) document.getElementById('hs-eca-planner')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [step, isMobile]);

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch { /* private mode */ }
  }, [state]);

  const firstRender = useRef(true);
  useEffect(() => {
    if (firstRender.current) { firstRender.current = false; return; }
    document.getElementById('hs-eca-planner')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [view]);

  const activeIndex = Math.max(0, state.children.findIndex((child) => child.id === state.activeId));
  const child = state.children[activeIndex];
  const updateChild = (patch: Partial<Child>) =>
    setState((current) => ({ ...current, children: current.children.map((item) => (item.id === child.id ? { ...item, ...patch } : item)) }));

  const interests = child.interests ?? [];
  const days = child.days ?? [];
  const cost: CostFilter = child.cost ?? 'all';
  const setInterests = (value: Interest[]) => updateChild({ interests: value });
  const setDays = (value: Weekday[]) => updateChild({ days: value });
  const setCost = (value: CostFilter) => updateChild({ cost: value });
  // Questions name the child being planned for, so families with several children know whose list this is.
  const who = child.name.trim() || state.children.length > 1 ? childLabel(child, activeIndex) : 'your child';

  const selected = child.selected.map((key) => activitiesByKey.get(key)).filter((item): item is Activity => Boolean(item));
  const pricing = pricingFor(selected, child.campus);

  const eligible = useMemo(() => catalog.activities.filter((activity) =>
    activity.campus === child.campus
    && activity.grades.includes(child.grade)
    && activity.sessions.length > 0
    && (child.showAssigned || !isSpecialKind(activity.kind))
    && (child.showAcademy || activity.kind !== 'academy')),
  // eslint-disable-next-line react-hooks/exhaustive-deps -- catalogInfo.version changes when the live list arrives
  [child.campus, child.grade, child.showAssigned, child.showAcademy, catalogInfo.version]);

  const interestCounts = useMemo(() => {
    const counts = new Map<Interest, number>();
    eligible.forEach((activity) => counts.set(interestOf(activity), (counts.get(interestOf(activity)) ?? 0) + 1));
    return counts;
  }, [eligible]);

  const activeFilterCount = interests.length + days.length + (cost !== 'all' ? 1 : 0) + (search.trim() ? 1 : 0);

  // Every filter except the day filter. The day buttons count from this, so their numbers match what
  // the list shows once a category, kind or search is chosen (ECA team feedback, 11 Dec 2026).
  const matchesOtherFilters = (activity: Activity) => {
    if (interests.length && !interests.includes(interestOf(activity))) return false;
    if (cost === 'included' && !activity.quotaBased) return false;
    if (cost === 'paid' && activity.quotaBased) return false;
    if (search.trim()) {
      const needle = search.trim().toLowerCase();
      if (![activity.title, activity.location ?? '', hof(activity).provider ?? ''].some((text) => text.toLowerCase().includes(needle))) return false;
    }
    if (hideClashes && !child.selected.includes(activity.key) && selected.some((item) => activitiesConflict(activity, item))) return false;
    return true;
  };
  const otherFiltered = eligible.filter(matchesOtherFilters);
  const dayCounts = countByDay(otherFiltered);
  const filtered = otherFiltered.filter((activity) => !days.length || activity.sessions.some((session) => days.includes(session.day)));

  const dayGroups = weekdays
    .filter((day) => !days.length || days.includes(day))
    .map((day) => ({
      day,
      items: filtered
        .filter((activity) => activity.sessions.some((session) => session.day === day))
        .sort((a, b) => (a.sessions.find((s) => s.day === day)!.startMinutes - b.sessions.find((s) => s.day === day)!.startMinutes) || a.title.localeCompare(b.title)),
    }))
    .filter((group) => group.items.length);

  // Swap in a clashing activity: drop whatever it clashes with, then add it. Plans never hold a clash.
  function swapIn(activity: Activity) {
    const clashKeys = selected.filter((item) => activitiesConflict(activity, item)).map((item) => item.key);
    updateChild({ selected: [...child.selected.filter((key) => !clashKeys.includes(key)), activity.key] });
  }

  function toggle(activity: Activity) {
    updateChild({
      selected: child.selected.includes(activity.key)
        ? child.selected.filter((key) => key !== activity.key)
        : [...child.selected, activity.key],
    });
  }

  function addChild() {
    const next = newChild(child.campus, child.grade);
    setState((current) => ({ children: [...current.children, next], activeId: next.id }));
  }

  function removeChild(id: string) {
    setState((current) => {
      const children = current.children.filter((item) => item.id !== id);
      if (!children.length) children.push(newChild());
      return { children, activeId: children.some((item) => item.id === current.activeId) ? current.activeId : children[0].id };
    });
  }
  const updateChildById = (id: string, patch: Partial<Child>) =>
    setState((current) => ({ ...current, children: current.children.map((item) => (item.id === id ? { ...item, ...patch } : item)) }));
  const selectChild = (id: string) => setState((current) => ({ ...current, activeId: id }));
  const many = state.children.length > 1;
  // Keep the active child's chip visible in the scrolling "Planning for" bar.
  useEffect(() => {
    document.querySelector('#hs-eca-planner .v3-focus-chip.is-active')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [state.activeId]);

  const toggleIn = <T,>(list: T[], value: T) => (list.includes(value) ? list.filter((item) => item !== value) : [...list, value]);
  const updated = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(catalogInfo.generatedAt));

  const week = (
    <WeekPanel
      child={child}
      label={childLabel(child, activeIndex)}
      allChildren={state.children}
      onSwitch={selectChild}
      selected={selected}
      pricing={pricing}
      onRemove={toggle}
      onChecklist={() => { setView('checklist'); setWeekOpen(false); }}
      onClose={() => setWeekOpen(false)}
    />
  );

  const howContent = (
    <>
          <p className="v2-eyebrow">How it works</p>
          <ol className="v3-how-steps">
            <li><span>1</span>Tell us your child's campus and year</li>
            <li><span>2</span>Narrow the list by interests, days and cost</li>
            <li><span>3</span>Add activities to your wish list and check the week</li>
            <li><span>4</span>Book in the Engage Parent Portal using your wish list</li>
          </ol>
          <div className="v3-fees">
            <p className="v2-eyebrow">Fees at a glance</p>
            <p><strong>{freeFor(child.campus)} HeadStart ECAs included</strong> each term at {CAMPUS_LABEL[child.campus]}. Each extra HeadStart ECA is <strong>{EXTRA_FEE[child.campus][term] === null ? 'a fee to be confirmed' : thb(EXTRA_FEE[child.campus][term] as number)}</strong> for {TERM_LABEL[term]}. Academies and outside providers charge their own fee.</p>
          </div>
          <p className="v2-fresh"><span className="v2-dot" aria-hidden="true" />List updated {updated}.{catalogInfo.stale ? ' This list may be out of date.' : ''} Nothing here is booked: all bookings are made in the Engage Parent Portal.</p>
        
    </>
  );
  const whoSection = (
      <section className="v3-step v3-who" aria-labelledby="v3-step-1">
        <div className="v3-who-main">
          <StepHeading n={1} id="v3-step-1" title="Who are you planning for?" hint="Choose your child's campus and year group. Planning for brothers and sisters too? Add each child separately." />
          {!many ? (
            <>
              <div className="v3-who-fields">
                <label className="v2-field">
                  <span>Child's name <em>(optional)</em></span>
                  <input value={child.name} maxLength={30} placeholder="Child 1" onChange={(event) => updateChild({ name: event.target.value })} />
                </label>
                <div className="v2-field">
                  <span>Campus</span>
                  <div className="v2-segment" role="radiogroup" aria-label="Campus">
                    {(['chaofah', 'cherngtalay'] as Campus[]).map((campus) => (
                      <button key={campus} role="radio" aria-checked={child.campus === campus} className={child.campus === campus ? 'is-on' : ''} onClick={() => updateChild({ campus, selected: [] })}>
                        {CAMPUS_LABEL[campus]}
                      </button>
                    ))}
                  </div>
                </div>
                <label className="v2-field">
                  <span>Year group (this year)</span>
                  <span className="v2-select">
                    <select value={child.grade} onChange={(event) => updateChild({ grade: event.target.value as Grade, selected: [] })}>
                      {grades.map((grade) => <option key={grade} value={grade}>{formatGrade(grade)}</option>)}
                    </select>
                    <ChevronDown size={16} />
                  </span>
                </label>
              </div>
              <div className="v3-assigned-row">
                <label className="v3-check-row">
                  <input type="checkbox" checked={child.showAssigned} onChange={(event) => updateChild({ showAssigned: event.target.checked })} />
                  <span className="v3-checkbox" aria-hidden="true"><Check size={14} /></span>
                  <span><strong>School assigned ECA</strong></span>
                </label>
                <InfoTip id="v3-assigned-help" text={ASSIGNED_HELP} />
              </div>
              <div className="v3-assigned-row">
                <label className="v3-check-row">
                  <input type="checkbox" checked={Boolean(child.showAcademy)} onChange={(event) => updateChild({ showAcademy: event.target.checked })} />
                  <span className="v3-checkbox" aria-hidden="true"><Check size={14} /></span>
                  <span><strong>Enrolled in a HeadStart Academy</strong></span>
                </label>
                <InfoTip id="v3-academy-help" text={ACADEMY_HELP} />
              </div>
            </>
          ) : (
            <div className="v3-kids" role="radiogroup" aria-label="Choose which child you are planning for">
              <div className="v3-kids-head">
                <span />
                <span>Name</span><span>Campus</span><span>Year group</span><span className="v3-kids-head-tip">School assigned ECA <InfoTip id="v3-assigned-help-head" text={ASSIGNED_HELP} /></span><span className="v3-kids-head-tip">HeadStart Academy <InfoTip id="v3-academy-help-head" text={ACADEMY_HELP} /></span><span />
              </div>
              {state.children.map((item, index) => {
                const on = item.id === child.id;
                const label = childLabel(item, index);
                return (
                  <div key={item.id} className={`v3-kid ${on ? 'is-active' : ''}`} onClick={() => { if (!on) selectChild(item.id); }}>
                    <button role="radio" aria-checked={on} className="v3-kid-pick" onClick={(event) => { event.stopPropagation(); selectChild(item.id); }}>
                      <span className="v3-kid-dot" aria-hidden="true" />
                      <span className="v3-kid-state">{on ? 'Planning' : 'Plan'}</span>
                      <span className="sr-only"> for {label}</span>
                    </button>
                    <input className="v3-kid-input" aria-label={`Name for child ${index + 1}`} value={item.name} maxLength={30} placeholder={`Child ${index + 1}`} onChange={(event) => updateChildById(item.id, { name: event.target.value })} />
                    <div className="v2-segment is-compact" role="radiogroup" aria-label={`Campus for ${label}`}>
                      {(['chaofah', 'cherngtalay'] as Campus[]).map((campus) => (
                        <button key={campus} role="radio" aria-checked={item.campus === campus} className={item.campus === campus ? 'is-on' : ''} onClick={() => updateChildById(item.id, { campus, selected: [] })}>
                          {campus === 'chaofah' ? 'Chaofah' : 'Cherngtalay'}
                        </button>
                      ))}
                    </div>
                    <span className="v2-select">
                      <select aria-label={`Year group for ${label}`} value={item.grade} onChange={(event) => updateChildById(item.id, { grade: event.target.value as Grade, selected: [] })}>
                        {grades.map((grade) => <option key={grade} value={grade}>{formatGrade(grade)}</option>)}
                      </select>
                      <ChevronDown size={16} />
                    </span>
                    <label className="v3-check-row is-compact" title="Booster, VAPP, AEN or EAL. Only tick this if the school has told you.">
                      <input type="checkbox" checked={item.showAssigned} onChange={(event) => updateChildById(item.id, { showAssigned: event.target.checked })} />
                      <span className="v3-checkbox" aria-hidden="true"><Check size={14} /></span>
                      <span>Yes</span>
                    </label>
                    <label className="v3-check-row is-compact" title="Only tick this if your child is enrolled in a HeadStart Academy.">
                      <input type="checkbox" checked={Boolean(item.showAcademy)} onChange={(event) => updateChildById(item.id, { showAcademy: event.target.checked })} />
                      <span className="v3-checkbox" aria-hidden="true"><Check size={14} /></span>
                      <span>Yes</span>
                    </label>
                    <button className="v3-kid-remove" aria-label={`Remove ${label}`} onClick={(event) => { event.stopPropagation(); removeChild(item.id); }}><X size={16} /></button>
                  </div>
                );
              })}
              <p className="v3-kids-note">The highlighted child is the one you're choosing activities for below. School assigned ECA means Booster, VAPP, AEN or EAL; only tick it if the school has offered your child a place. Tick HeadStart Academy only if your child is enrolled in one.</p>
            </div>
          )}
          <div className="v3-who-actions">
            <button className="v2-btn is-ghost" onClick={addChild}><Plus size={16} />Add another child</button>
          </div>
        </div>
        <aside className="v3-how" aria-label="How it works">{howContent}</aside>
      </section>
  );
  const questions = (
        <div className="v3-questions">
          <fieldset className="v3-question v3-q-interests">
            <legend className="v3-legend">
              <span>What does {who} enjoy?</span>
              {interests.length > 0 && <button type="button" className="v3-clear-q" onClick={() => setInterests([])}><X size={13} aria-hidden="true" />Clear {interests.length}<span className="sr-only"> interest {interests.length === 1 ? 'choice' : 'choices'}</span></button>}
            </legend>
            <div className="v3-tiles" style={{ '--cols': Math.ceil(INTERESTS.filter((item) => interestCounts.get(item.id)).length / 2) } as React.CSSProperties}>
              {INTERESTS.filter((item) => interestCounts.get(item.id)).map((item) => {
                const Icon = INTEREST_ICONS[item.id];
                const on = interests.includes(item.id);
                return (
                  <button key={item.id} className={`v3-tile ${on ? 'is-on' : ''}`} aria-pressed={on} onClick={() => setInterests(toggleIn(interests, item.id))}>
                    <Icon size={20} />
                    <span className="v3-tile-label">{item.label}</span>
                    {on && <Check className="v3-tile-tick" size={15} />}
                  </button>
                );
              })}
            </div>
          </fieldset>
          <fieldset className="v3-question">
            <legend className="v3-legend">
              <span>Days {who} is free</span>
              {days.length > 0 && <button type="button" className="v3-clear-q" onClick={() => setDays([])}><X size={13} aria-hidden="true" />Clear {days.length}<span className="sr-only"> {days.length === 1 ? 'day' : 'days'}</span></button>}
            </legend>
            <div className="v3-days">
              {weekdays.map((day) => {
                const on = days.includes(day);
                const count = dayCounts.get(day) ?? 0;
                return (
                  <button key={day} className={`v3-day ${on ? 'is-on' : ''}`} aria-pressed={on} disabled={!count && !on} onClick={() => setDays(toggleIn(days, day))}>
                    <strong>{DAY_SHORT[day]}</strong>
                    <span>{count ? `${count} ${count === 1 ? 'activity' : 'activities'}` : 'none'}</span>
                  </button>
                );
              })}
            </div>
          </fieldset>
          <fieldset className="v3-question">
            <legend>What kind of activity for {who}?</legend>
            <div className="v3-cost" role="radiogroup" aria-label="What kind of activity?">
              {([
                ['all', 'Show everything', 'HeadStart ECAs and fee-paid activities'],
                ['included', 'HeadStart ECAs', `${freeFor(child.campus)} included each term, extras ${EXTRA_FEE[child.campus][term] === null ? 'fee TBC' : thb(EXTRA_FEE[child.campus][term] as number)}`],
                ['paid', 'Fee-paid activities', 'Academies and outside providers'],
              ] as Array<['all' | 'included' | 'paid', string, string]>).map(([value, label, hint]) => (
                <button key={value} role="radio" aria-checked={cost === value} className={`v3-option ${cost === value ? 'is-on' : ''}`} onClick={() => setCost(value)}>
                  <span className="v3-radio" aria-hidden="true" />
                  <span><strong>{label}</strong><small>{hint}</small></span>
                </button>
              ))}
            </div>
          </fieldset>
        </div>
  );


  // ---------------- Phone layouts (mockup options M1/M2/M3) ----------------
  const oneDay = MOBILE_MODE !== 1;
  const currentDay = mDay && dayGroups.some((group) => group.day === mDay) ? mDay : dayGroups[0]?.day ?? null;
  const shownGroups = oneDay ? dayGroups.filter((group) => group.day === currentDay) : dayGroups;
  const dayIndex = dayGroups.findIndex((group) => group.day === currentDay);
  const goDay = (dir: number) => {
    const next = dayGroups[dayIndex + dir];
    if (next) { setMDay(next.day); setExpanded(null); document.querySelector('#hs-eca-planner .v5-list')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  };
  const clearAll = () => { setInterests([]); setCost('all'); setDays([]); setSearch(''); setHideClashes(false); };
  const chips = [
    ...interests.map((item) => ({ key: `i-${item}`, label: interestLabel(item), clear: () => setInterests(interests.filter((x) => x !== item)) })),
    ...days.map((day) => ({ key: `d-${day}`, label: DAY_SHORT[day], clear: () => setDays(days.filter((x) => x !== day)) })),
    ...(cost !== 'all' ? [{ key: 'cost', label: cost === 'included' ? 'HeadStart ECAs' : 'Fee-paid', clear: () => setCost('all') }] : []),
    ...(search.trim() ? [{ key: 'q', label: `"${search.trim()}"`, clear: () => setSearch('') }] : []),
    ...(hideClashes ? [{ key: 'hc', label: 'No clashes', clear: () => setHideClashes(false) }] : []),
  ];
  const chipRow = chips.length > 0 && (
    <div className="v5-chips">
      {chips.map((chip) => <button key={chip.key} className="v5-chip" onClick={chip.clear}>{chip.label}<X size={13} aria-label="Remove" /></button>)}
      <button className="v2-link" onClick={clearAll}>Clear all</button>
    </div>
  );
  const kidChips = many && (
    <div className="v5-kids" role="tablist" aria-label="Planning for">
      {state.children.map((item, index) => (
        <button key={item.id} role="tab" aria-selected={item.id === child.id} className={`v5-kid ${item.id === child.id ? 'is-on' : ''}`} onClick={() => { selectChild(item.id); setExpanded(null); }}>
          {childLabel(item, index)}<span>{item.selected.length}</span>
        </button>
      ))}
    </div>
  );
  const dayTabs = dayGroups.length > 0 && (
    <nav className="v5-daytabs" aria-label="Days">
      {dayGroups.map((group) => {
        const on = oneDay ? group.day === currentDay : group.day === mDay;
        return (
          <button
            key={group.day}
            className={`v5-daytab ${on ? 'is-on' : ''}`}
            aria-pressed={on}
            onClick={() => {
              setMDay(group.day); setExpanded(null);
              if (!oneDay) document.getElementById(`v5-day-${group.day}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }}
          >
            {DAY_SHORT[group.day]}<small>{group.items.length}</small>
          </button>
        );
      })}
    </nav>
  );
  const filterButton = (
    <button className="v5-filter-btn" onClick={() => setFiltersOpen(true)}>
      <SlidersHorizontal size={16} />Filters{activeFilterCount + (hideClashes ? 1 : 0) > 0 && <span>{activeFilterCount + (hideClashes ? 1 : 0)}</span>}
    </button>
  );
  const mCards = (group: { day: Weekday; items: Activity[] }) => group.items.map((activity) => {
    const isSelected = child.selected.includes(activity.key);
    const clashes = isSelected ? [] : selected.filter((item) => activitiesConflict(activity, item));
    const id = `${group.day}-${activity.key}`;
    return (
      <MobileCard
        key={id}
        activity={activity}
        day={group.day}
        selected={isSelected}
        clashes={clashes}
        price={priceFor(activity, isSelected ? child.selected : [...child.selected, activity.key])}
        expanded={expanded === id}
        onExpand={() => setExpanded((current) => (current === id ? null : id))}
        onToggle={() => toggle(activity)}
        onAskSwap={() => setSwapTarget(activity)}
      />
    );
  });
  const list = (
    <main
      className="v5-list"
      aria-live="polite"
      onTouchStart={(event) => { touchX.current = event.touches[0].clientX; }}
      onTouchEnd={(event) => {
        if (!oneDay || touchX.current === null) return;
        const dx = event.changedTouches[0].clientX - touchX.current;
        touchX.current = null;
        if (Math.abs(dx) > 70) goDay(dx < 0 ? 1 : -1);
      }}
    >
      {oneDay && currentDay && (
        <div className="v5-dayhead">
          <button aria-label="Previous day" disabled={dayIndex <= 0} onClick={() => goDay(-1)}><ChevronLeft size={20} /></button>
          <h3>{DAY_LABEL[currentDay]}<small>{dayGroups[dayIndex]?.items.length} activities</small></h3>
          <button aria-label="Next day" disabled={dayIndex >= dayGroups.length - 1} onClick={() => goDay(1)}><ChevronRight size={20} /></button>
        </div>
      )}
      {shownGroups.length ? shownGroups.map((group) => (
        <section key={group.day} id={`v5-day-${group.day}`} className="v5-day">
          {!oneDay && <h3 className="v5-dayname">{DAY_LABEL[group.day]}<small>{group.items.length}</small></h3>}
          <div className="v5-cards">{mCards(group)}</div>
        </section>
      )) : (
        <div className="v2-empty"><p>No activities match these filters.</p><button className="v2-btn is-outline" onClick={clearAll}>Clear filters</button></div>
      )}
      {oneDay && dayGroups[dayIndex + 1] && (
        <button className="v5-nextday" onClick={() => goDay(1)}>Next: {DAY_LABEL[dayGroups[dayIndex + 1].day]} ({dayGroups[dayIndex + 1].items.length})<ChevronRight size={18} /></button>
      )}
    </main>
  );
  const filterTools = (
    <div className="v5-tools">
      <label className="v2-search"><Search size={17} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Looking for something specific?" aria-label="Search activities" /></label>
      <label className="v2-toggle"><input type="checkbox" checked={hideClashes} onChange={(event) => setHideClashes(event.target.checked)} /><span />Hide clashes with {who}'s choices</label>
    </div>
  );
  const sheetDrag = (close: () => void) => ({
    onTouchStart: (event: React.TouchEvent) => { sheetY.current = event.touches[0].clientY; },
    onTouchEnd: (event: React.TouchEvent) => {
      if (sheetY.current !== null && event.changedTouches[0].clientY - sheetY.current > 90) close();
      sheetY.current = null;
    },
  });
  const filterSheet = filtersOpen && (
    <div className="v5-sheet" role="dialog" aria-modal="true" aria-label={`Filters for ${who}`} onMouseDown={(event) => event.target === event.currentTarget && setFiltersOpen(false)}>
      <div className="v5-sheet-panel">
        <div className="v5-sheet-handle" {...sheetDrag(() => setFiltersOpen(false))} />
        <div className="v5-sheet-head">
          <h3>Filters for {childLabel(child, activeIndex)}</h3>
          {(activeFilterCount > 0 || hideClashes) && <button className="v2-link" onClick={clearAll}>Clear all</button>}
          <button className="v5-sheet-x" onClick={() => setFiltersOpen(false)} aria-label="Close filters"><X size={18} /></button>
        </div>
        <div className="v5-sheet-body">{filterTools}{questions}</div>
        <div className="v5-sheet-foot"><button className="v2-btn is-gold is-wide" onClick={() => setFiltersOpen(false)}>Show {filtered.length} activities</button></div>
      </div>
    </div>
  );
  const swapSheet = swapTarget && (
    <div className="v5-sheet" role="dialog" aria-modal="true" aria-label="Swap activity" onMouseDown={(event) => event.target === event.currentTarget && setSwapTarget(null)}>
      <div className="v5-sheet-panel is-small">
        <div className="v5-sheet-handle" {...sheetDrag(() => setSwapTarget(null))} />
        <h3 className="v5-swap-title">Swap in {cleanTitle(swapTarget.title).main}?</h3>
        <p className="v5-swap-text">It clashes with <strong>{selected.filter((item) => activitiesConflict(swapTarget, item)).map((item) => cleanTitle(item.title).main).join(' and ')}</strong>, which will come out of {childLabel(child, activeIndex)}'s plan.</p>
        <div className="v5-sheet-actions">
          <button className="v2-btn is-outline" onClick={() => setSwapTarget(null)}>Cancel</button>
          <button className="v2-btn is-gold" onClick={() => { swapIn(swapTarget); setSwapTarget(null); }}><ArrowLeftRight size={15} />Swap</button>
        </div>
      </div>
    </div>
  );
  const weekSheet = weekOpen && (
    <div className="v2-sheet v5-weeksheet" role="dialog" aria-modal="true" aria-label="My week" onMouseDown={(event) => event.target === event.currentTarget && setWeekOpen(false)}>
      <div className="v5-weekwrap"><div className="v5-sheet-handle is-light" {...sheetDrag(() => setWeekOpen(false))} />{week}</div>
    </div>
  );
  const bottomBar = selected.length > 0 && (
    <div className="v2-bottom-bar v5-bottom">
      <button onClick={() => setWeekOpen(true)}>
        <span><strong>{childLabel(child, activeIndex)}</strong> · <strong>{selected.length}</strong> chosen · <strong>{thb(pricing.total)}</strong></span>
        <span className="v2-bottom-cta">View week<ChevronDown size={16} /></span>
      </button>
    </div>
  );
  const howDetails = (
    <details className="v5-how"><summary>How it works &amp; fees</summary><div className="v3-how">{howContent}</div></details>
  );
  const summary = (
    <div className="v5-summary">
      <div>
        <p className="v2-eyebrow">Planning for</p>
        <strong>{childLabel(child, activeIndex)}</strong>
        <span>{CAMPUS_LABEL[child.campus]} · {formatGrade(child.grade)} · {TERM_LABEL[term]}</span>
      </div>
      <button className="v2-btn is-outline is-small" onClick={() => setEditWho(true)}>Change</button>
    </div>
  );

  const mobileListView = (
    <div className={`v2 v5m mode-${MOBILE_MODE} more-${MORE_STYLE}`}>
      {!state.setupDone || editWho ? (
        <>
          {whoSection}
          {howDetails}
          <button className="v2-btn is-gold is-wide v5-show" onClick={() => { setState((current) => ({ ...current, setupDone: true })); setEditWho(false); setTimeout(() => document.querySelector('#hs-eca-planner .v5-topbar')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50); }}>
            Show {eligible.length} activities for {childLabel(child, activeIndex)}
          </button>
        </>
      ) : summary}
      <div className="v5-topbar">
        {kidChips}
        <div className="v5-topbar-row">{filterButton}{dayTabs}</div>
      </div>
      {chipRow}
      <p className="v5-count">Showing <strong>{filtered.length}</strong> of {eligible.length} for {childLabel(child, activeIndex)}</p>
      {list}
      {bottomBar}
      {inPortal(filterSheet)}{inPortal(swapSheet)}{inPortal(weekSheet)}
    </div>
  );

  const STEP_NAMES = ['Who', 'Filters', 'Activities', 'Your week'];
  const wizardView = (
    <div className={`v2 v5m mode-3 more-${MORE_STYLE}`}>
      <nav className="v5-progress" aria-label="Steps">
        {STEP_NAMES.map((name, index) => (
          <button key={name} className={`${step === index + 1 ? 'is-on' : ''} ${step > index + 1 ? 'is-done' : ''}`} onClick={() => (index === 3 ? setWeekOpen(true) : setStep(index + 1))} aria-current={step === index + 1 ? 'step' : undefined}>
            <span>{step > index + 1 ? <Check size={13} /> : index + 1}</span>{name}
          </button>
        ))}
      </nav>
      {step === 1 && <>{whoSection}{howDetails}</>}
      {step === 2 && (
        <section className="v5-panel">
          <StepHeading n={2} title={`What suits ${childLabel(child, activeIndex)}?`} hint="Optional. Pick as many as you like, or skip this step to see everything." />
          {filterTools}
          {questions}
        </section>
      )}
      {step === 3 && (
        <>
          {kidChips}
          <div className="v5-topbar">
            <div className="v5-topbar-row">{filterButton}{dayTabs}</div>
          </div>
          {chipRow}
          {list}
        </>
      )}
      {step === 4 && <section className="v5-weekstep">{week}</section>}
      <div className="v5-wizard-foot">
        {step > 1 ? <button className="v2-btn is-outline" onClick={() => setStep(step - 1)}><ChevronLeft size={16} />Back</button> : <span />}
        {step === 1 && <button className="v2-btn is-gold" onClick={() => setStep(2)}>Next: filters<ChevronRight size={16} /></button>}
        {step === 2 && <button className="v2-btn is-gold" onClick={() => setStep(3)}>Show {filtered.length}<ChevronRight size={16} /></button>}
        {step === 3 && <button className="v2-btn is-gold" onClick={() => setWeekOpen(true)}>Your week · {selected.length}<ChevronRight size={16} /></button>}
        {step === 4 && <button className="v2-btn is-gold" disabled={!selected.length} onClick={() => setView('checklist')}><ClipboardList size={16} />Wish list</button>}
      </div>
      {inPortal(filterSheet)}{inPortal(swapSheet)}{inPortal(weekSheet)}
    </div>
  );

  if (view === 'checklist') {
    return (
      <div className="v2">
        <Checklist children={state.children} onBack={() => setView('browse')} />
      </div>
    );
  }

  if (isMobile) return MOBILE_MODE === 3 ? wizardView : mobileListView;

  return (
    <div className={`v2 ${many ? 'has-focus' : ''} more-${MORE_STYLE}`}>
      {whoSection}

      {many && (
        <div className="v3-focus" role="tablist" aria-label="Planning for">
          <span className="v3-focus-label">Planning for</span>
          <div className="v3-focus-chips">
            {state.children.map((item, index) => (
              <button
                key={item.id}
                role="tab"
                aria-selected={item.id === child.id}
                className={`v3-focus-chip ${item.id === child.id ? 'is-active' : ''}`}
                onClick={() => selectChild(item.id)}
              >
                <strong>{childLabel(item, index)}</strong>
                <small>{item.campus === 'chaofah' ? 'Chaofah' : 'Cherngtalay'} · {formatGrade(item.grade)}</small>
                <span className="v3-focus-count" aria-label={`${item.selected.length} chosen`}>{item.selected.length}</span>
              </button>
            ))}
            <button className="v3-focus-add" onClick={addChild}><Plus size={15} />Add child</button>
          </div>
        </div>
      )}

      <section className="v3-step v3-narrow" aria-labelledby="v3-step-2">
        <div className="v3-step-head">
          <StepHeading n={2} id="v3-step-2" title="Narrow it down" hint={`Optional. Pick as many as you like in each question, or leave one blank to see everything.${state.children.length > 1 ? " Each child keeps their own choices." : ""}`} />
          {activeFilterCount > 0 && (
            <button className="v2-btn is-outline is-small" onClick={() => { setInterests([]); setCost('all'); setDays([]); setSearch(''); }}>
              <X size={15} />Clear {activeFilterCount} {activeFilterCount === 1 ? 'choice' : 'choices'}
            </button>
          )}
        </div>
        {questions}
      </section>

      <div className="v2-layout">
        <main className="v2-results v3-step v3-choose" aria-live="polite">
          <div className="v3-results-head">
            <StepHeading n={3} title="Choose activities" hint="Tap Add to wish list on anything you like. We'll flag anything that clashes with what you've already chosen." />
            <div className="v3-results-tools">
              <label className="v2-search"><Search size={17} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Looking for something specific?" aria-label="Search activities" /></label>
              <label className="v2-toggle"><input type="checkbox" checked={hideClashes} onChange={(event) => setHideClashes(event.target.checked)} /><span />Hide clashes</label>
            </div>
          </div>
          <div className="v3-results-bar">
            <p className="v2-result-count">Showing <strong>{filtered.length}</strong> of {eligible.length} for {childLabel(child, activeIndex)} · {CAMPUS_LABEL[child.campus]}, {formatGrade(child.grade)}</p>
            {dayGroups.length > 1 && (
              <nav className="v3-jump" aria-label="Jump to a day">
                <span>Jump to</span>
                {dayGroups.map((group) => (
                  <a
                    key={group.day}
                    href={`#v3-day-${group.day}`}
                    onClick={(event) => { event.preventDefault(); document.getElementById(`v3-day-${group.day}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }}
                  >
                    {DAY_SHORT[group.day]}<small>{group.items.length}</small>
                  </a>
                ))}
              </nav>
            )}
          </div>
          {dayGroups.length ? dayGroups.map((group) => (
            <section key={group.day} id={`v3-day-${group.day}`} className="v2-day">
              <div className="v3-day-heading"><h3 className="v3-day-name">{DAY_LABEL[group.day]}</h3><span className="v3-day-count">{group.items.length} {group.items.length === 1 ? 'activity' : 'activities'}</span></div>
              <div className="v2-grid">
                {group.items.map((activity) => {
                  const isSelected = child.selected.includes(activity.key);
                  const clashes = isSelected ? [] : selected.filter((item) => activitiesConflict(activity, item));
                  return (
                    <ActivityCardV2
                      key={`${group.day}-${activity.key}`}
                      activity={activity}
                      day={group.day}
                      selected={isSelected}
                      clashes={clashes}
                      price={priceFor(activity, isSelected ? child.selected : [...child.selected, activity.key])}
                      onToggle={() => toggle(activity)}
                      onSwap={() => swapIn(activity)}
                      expanded={expanded === `${group.day}-${activity.key}`}
                      onExpand={() => setExpanded((current) => (current === `${group.day}-${activity.key}` ? null : `${group.day}-${activity.key}`))}
                    />
                  );
                })}
              </div>
            </section>
          )) : (
            <div className="v2-empty"><p>No activities match these filters.</p><button className="v2-btn is-outline" onClick={() => { setInterests([]); setCost('all'); setDays([]); setSearch(''); setHideClashes(false); }}>Clear filters</button></div>
          )}
        </main>
        <aside className="v2-week-col">{week}</aside>
      </div>

      <div className="v2-bottom-bar">
        <button onClick={() => setWeekOpen(true)}>
          <span>{many && <><strong>{childLabel(child, activeIndex)}</strong> · </>}<strong>{selected.length}</strong> chosen · <strong>{thb(pricing.total)}</strong></span>
          <span className="v2-bottom-cta">View week<ChevronDown size={16} /></span>
        </button>
      </div>
      {weekOpen && <div className="v2-sheet" role="dialog" aria-modal="true" aria-label="My week" onMouseDown={(event) => event.target === event.currentTarget && setWeekOpen(false)}>{week}</div>}
    </div>
  );
}

interface CardProps { activity: Activity; day: Weekday; selected: boolean; clashes: Activity[]; price: number | null; onToggle: () => void; onSwap: () => void }
// "Read the full description" line under cut-off blurbs.
const MORE_STYLE = 'd';

// Descriptions come from the sheet's Website Descriptions tab; none are filled in yet.
const SAMPLE_BLURBS: Record<string, string> = {};

/** Blurb clamped to 3 lines; if it's cut off, the full text shows on hover, keyboard focus or tap. */
function Blurb({ text }: { text: string | null }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const [truncated, setTruncated] = useState(false);
  const [open, setOpen] = useState(false);
  const shown = text ?? 'Description coming soon from the ECA team: what the activity involves, who it suits and anything to bring.';
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const check = () => setTruncated(el.scrollHeight > el.clientHeight + 1);
    check();
    const observer = new ResizeObserver(check);
    observer.observe(el);
    return () => observer.disconnect();
  }, [shown]);
  return (
    <div
      className={`v4-blurb-wrap ${truncated ? 'is-truncated' : ''} ${open ? 'is-open' : ''}`}
      tabIndex={truncated ? 0 : undefined}
      role={truncated ? 'button' : undefined}
      aria-label={truncated ? 'Read the full description' : undefined}
      onClick={() => truncated && setOpen(!open)}
      onBlur={() => setOpen(false)}
      onMouseLeave={() => setOpen(false)}
    >
      <p ref={ref} className={`v4-blurb ${text ? '' : 'is-placeholder'}`}>{shown}</p>
      {truncated && (
        <span className="v4-more-chip" aria-hidden="true">
          <span className="is-a">Read more</span>
          <span className="is-b">… more</span>
          <span className="is-c"><Plus size={13} /></span>
        </span>
      )}
      <span className={`v4-more-line ${truncated ? '' : 'is-empty'}`} aria-hidden="true">Read the full description<ChevronDown size={14} /></span>
      {truncated && <p className="v4-blurb-tip" role="tooltip">{shown}</p>}
    </div>
  );
}

function MobileCard({ activity, day, selected, clashes, price, onToggle, onAskSwap, expanded, onExpand }: {
  activity: Activity; day: Weekday; selected: boolean; clashes: Activity[]; price: number | null;
  onToggle: () => void; onAskSwap: () => void; expanded: boolean; onExpand: () => void;
}) {
  const { main, detail } = cleanTitle(activity.title);
  const session = activity.sessions.find((item) => item.day === day)!;
  const otherDays = activity.sessions.filter((item) => item.day !== day);
  const included = price === 0;
  const fees = termFees(activity);
  const extra = hof(activity);
  const Icon = INTEREST_ICONS[interestOf(activity)];
  const clashNames = clashes.map((item) => cleanTitle(item.title).main).join(' and ');
  const action = !selected && clashes.length ? 'swap' : selected ? 'added' : 'add';
  const act = (event: React.MouseEvent) => { event.stopPropagation(); if (action === 'swap') onAskSwap(); else onToggle(); };
  const blurb = extra.description ?? SAMPLE_BLURBS[activity.key] ?? null;
  const feeText = included ? 'Included in free ECAs' : price === null ? 'Extra fee to be confirmed'
    : fees?.perSession ? `${fees.weeks} × ${fees.perSession.toLocaleString('en-GB')}${fees.admin ? ` + ${fees.admin.toLocaleString('en-GB')} admin` : ''} THB`
      : activity.quotaBased ? 'Extra HeadStart ECA' : 'Term fee';
  const label = action === 'add' ? 'Add to wish list' : action === 'added' ? 'Added' : 'Swap in';
  return (
    <article className={`v5-card ${selected ? 'is-selected' : ''} ${clashes.length ? 'is-clash' : ''} ${expanded ? 'is-open' : ''}`}>
      {clashes.length > 0 && <p className="v4-clash-chip"><AlertTriangle size={13} aria-hidden="true" /><span>Clashes with {clashNames}</span></p>}
      <button className="v5-card-main" onClick={onExpand} aria-expanded={expanded}>
        <span className="v5-card-top">
          <span className="v3-cat"><Icon size={13} aria-hidden="true" />{interestLabel(interestOf(activity))}</span>
          <span className={`v2-price ${included ? 'is-included' : ''}`}>{priceLabel(price)}</span>
        </span>
        <span className="v5-card-title">{main}</span>
        <span className="v5-card-when"><Clock size={13} aria-hidden="true" />{DAY_SHORT[day]} {session.start}–{session.end}{otherDays.length ? ` +${otherDays.length}` : ''}<span className="v5-dot">·</span>{activity.location ?? 'Place TBC'}</span>
        <span className="v5-card-hint">{expanded ? 'Show less' : 'Details'}<ChevronDown size={14} /></span>
      </button>
      <button className={`v5-act is-${action}`} onClick={act} aria-label={`${label}: ${main}`} aria-pressed={selected}>
        {action === 'add' ? <Plus size={20} /> : action === 'added' ? <Check size={20} /> : <ArrowLeftRight size={18} />}
      </button>
      {expanded && (
        <div className="v5-card-more">
          {detail && <p className="v2-card-detail">{detail}</p>}
          <p className={`v5-blurb ${blurb ? '' : 'is-placeholder'}`}>{blurb ?? 'Description coming soon from the ECA team: what the activity involves, who it suits and anything to bring.'}</p>
          <ul className="v2-meta">
            <li><CalendarDays size={15} aria-hidden="true" /><span>{fees?.weeks ? `${fees.weeks} sessions · ${TERM_LABEL[TERM]}` : `${TERM_LABEL[TERM]} · sessions TBC`}</span></li>
            <li><Building2 size={15} aria-hidden="true" /><span>{extra.provider ? `Run by ${extra.provider}` : activity.invitationOnly ? 'By invitation or selection' : KIND_LABEL[activity.kind] ?? 'HeadStart ECA'}</span></li>
          </ul>
          <dl className="v2-more v4-facts">
            <dt>Group size</dt><dd>{activity.capacityMax !== null ? `${activity.capacityMin}–${activity.capacityMax}` : 'TBC'}</dd>
            <dt>Fee</dt><dd>{feeText}</dd>
          </dl>
          <button className={`v2-btn is-wide ${action === 'added' ? 'is-gold' : action === 'swap' ? 'is-outline' : ''}`} onClick={act}>
            {action === 'add' ? <Plus size={16} /> : action === 'added' ? <Check size={16} /> : <ArrowLeftRight size={15} />}{label}
          </button>
        </div>
      )}
    </article>
  );
}

const KIND_LABEL: Record<string, string> = {
  headstart: 'HeadStart ECA', booster: 'Booster', academy: 'HeadStart Academy', external: 'Outside provider',
  'paid-headstart': 'HeadStart fee-paid ECA', vapp: 'Very Able Pupil Programme', aen: 'Additional support', eal: 'EAL',
};

/**
 * Card layout A, expanded (chosen 24 Nov 2026). Every card is the same size: each piece has a fixed slot
 * (title 2 lines, year line 1, blurb 3, four info lines, details box with 2 rows, buttons). The clash note
 * is a chip on the top edge and the swap confirmation overlays the bottom, so neither changes the height.
 */
function ActivityCardV2({ activity, day, selected, clashes, price, onToggle, onSwap, expanded, onExpand }: CardProps & { expanded: boolean; onExpand: () => void }) {
  const [confirmSwap, setConfirmSwap] = useState(false);
  const clashNames = clashes.map((item) => cleanTitle(item.title).main).join(' and ');
  const { main, detail } = cleanTitle(activity.title);
  const session = activity.sessions.find((item) => item.day === day)!;
  const otherDays = activity.sessions.filter((item) => item.day !== day);
  const included = price === 0;
  const fees = termFees(activity);
  const extra = hof(activity);
  const CategoryIcon = INTEREST_ICONS[interestOf(activity)];
  const feeText = included
    ? 'Included in free ECAs'
    : price === null
      ? 'Extra fee to be confirmed'
      : fees?.perSession
        ? `${fees.weeks} × ${fees.perSession.toLocaleString('en-GB')}${fees.admin ? ` + ${fees.admin.toLocaleString('en-GB')} admin` : ''} THB`
        : activity.quotaBased
          ? 'Extra HeadStart ECA'
          : 'Term fee';
  return (
    <article className={`v2-card v4-card is-compact ${selected ? 'is-selected' : ''} ${clashes.length ? 'is-clash' : ''} ${expanded ? 'is-open' : ''}`}>
      {clashes.length > 0 && (
        <p className="v4-clash-chip" title={`Clashes with ${clashNames}`}>
          <AlertTriangle size={13} aria-hidden="true" /><span>Clashes with {clashNames}</span>
        </p>
      )}
      <div className="v2-card-top">
        <span className="v3-cat"><CategoryIcon size={14} aria-hidden="true" />{interestLabel(interestOf(activity))}</span>
        <span className={`v2-price ${included ? 'is-included' : ''}`}>{priceLabel(price)}</span>
      </div>
      <h4 className="v2-card-title v4-title" title={main}>{main}</h4>
      <p className="v2-card-detail v4-line">{detail || '\u00a0'}</p>
      <ul className="v2-meta v4-meta">
        <li><Clock size={15} aria-hidden="true" /><span>{DAY_SHORT[day]} {session.start}–{session.end}{otherDays.length ? ` + ${otherDays.map((item) => DAY_SHORT[item.day]).join(', ')}` : ''}</span></li>
      </ul>
      {/* Details stay hidden until asked for, on desktop as on phones (ECA team feedback, 11 Dec 2026). */}
      {expanded && (
        <div className="v4-card-more" id={`v4-more-${day}-${activity.key}`}>
          <p className={`v4-blurb-full ${extra.description ?? SAMPLE_BLURBS[activity.key] ? '' : 'is-placeholder'}`}>{extra.description ?? SAMPLE_BLURBS[activity.key] ?? 'Description coming soon from the ECA team: what the activity involves, who it suits and anything to bring.'}</p>
          <ul className="v2-meta v4-meta">
        <li><MapPin size={15} aria-hidden="true" /><span>{activity.location ? `${activity.offCampus ? 'Off campus · ' : ''}${activity.location}` : 'Location to be confirmed'}</span></li>
        <li><CalendarDays size={15} aria-hidden="true" /><span>{fees?.weeks ? `${fees.weeks} sessions · ${TERM_LABEL[TERM]}` : `${TERM_LABEL[TERM]} · sessions TBC`}</span></li>
        <li><Building2 size={15} aria-hidden="true" /><span>{extra.provider ? `Run by ${extra.provider}` : activity.invitationOnly ? 'By invitation or selection' : KIND_LABEL[activity.kind] ?? 'HeadStart ECA'}</span></li>
      </ul>
          <dl className="v2-more v4-facts">
            <dt>Group size</dt><dd>{activity.capacityMax !== null ? `${activity.capacityMin}–${activity.capacityMax}` : 'TBC'}</dd>
            <dt>Fee</dt><dd>{feeText}</dd>
          </dl>
        </div>
      )}
      <div className="v2-card-actions v4-actions">
        <button className="v4-details-btn" onClick={onExpand} aria-expanded={expanded} aria-controls={`v4-more-${day}-${activity.key}`}>
          {expanded ? 'Hide details' : 'Details'}<ChevronDown size={15} aria-hidden="true" />
        </button>
        {!selected && clashes.length > 0 ? (
          <button className="v2-btn is-outline" onClick={() => setConfirmSwap(true)}><ArrowLeftRight size={15} />Swap in</button>
        ) : (
          <button className={`v2-btn ${selected ? 'is-gold' : ''}`} onClick={onToggle} aria-pressed={selected}>
            {selected ? <><Check size={16} />Added</> : <><Plus size={16} />Add to wish list</>}
          </button>
        )}
      </div>
      {confirmSwap && clashes.length > 0 && (
        <div className="v3-swap v4-swap" role="group" aria-label="Swap activity">
          <p>This clashes with <strong>{clashNames}</strong>. Swap {clashes.length === 1 ? 'it' : 'them'} out for {main}?</p>
          <div className="v3-swap-actions">
            <button className="v2-btn is-gold" onClick={() => { onSwap(); setConfirmSwap(false); }}><ArrowLeftRight size={15} />Swap</button>
            <button className="v2-link" onClick={() => setConfirmSwap(false)}>Cancel</button>
          </div>
        </div>
      )}
    </article>
  );
}

interface WeekProps {
  child: Child; label: string; allChildren: Child[]; onSwitch: (id: string) => void; selected: Activity[]; pricing: ReturnType<typeof pricingFor>;
  onRemove: (activity: Activity) => void; onChecklist: () => void; onClose: () => void;
}
function ChildSwitcher({ children, activeId, onSwitch }: { children: Child[]; activeId: string; onSwitch: (id: string) => void }) {
  const [open, setOpen] = useState(false);
  const [focusIndex, setFocusIndex] = useState(0);
  const wrapRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const activeIndex = Math.max(0, children.findIndex((item) => item.id === activeId));
  const active = children[activeIndex];

  useEffect(() => {
    if (!open) return;
    const onDown = (event: MouseEvent) => { if (!wrapRef.current?.contains(event.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open]);
  useEffect(() => {
    if (open) (listRef.current?.children[focusIndex] as HTMLElement | undefined)?.focus();
  }, [open, focusIndex]);

  const choose = (id: string) => { onSwitch(id); setOpen(false); buttonRef.current?.focus(); };
  const openMenu = () => { setFocusIndex(activeIndex); setOpen(true); };
  const onListKey = (event: React.KeyboardEvent) => {
    if (event.key === 'Escape') { event.preventDefault(); setOpen(false); buttonRef.current?.focus(); }
    if (event.key === 'ArrowDown') { event.preventDefault(); setFocusIndex((i) => (i + 1) % children.length); }
    if (event.key === 'ArrowUp') { event.preventDefault(); setFocusIndex((i) => (i - 1 + children.length) % children.length); }
    if (event.key === 'Home') { event.preventDefault(); setFocusIndex(0); }
    if (event.key === 'End') { event.preventDefault(); setFocusIndex(children.length - 1); }
    if (event.key === 'Tab') setOpen(false);
  };

  return (
    <div className={`v3-switch ${open ? 'is-open' : ''}`} ref={wrapRef}>
      <button
        ref={buttonRef}
        type="button"
        className="v3-switch-button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`Planning for ${childLabel(active, activeIndex)}. Switch child`}
        onClick={() => (open ? setOpen(false) : openMenu())}
        onKeyDown={(event) => { if (event.key === 'ArrowDown' || event.key === 'ArrowUp') { event.preventDefault(); openMenu(); } }}
      >
        <span className="v3-switch-initial" aria-hidden="true">{childLabel(active, activeIndex).charAt(0)}</span>
        <span className="v3-switch-name">{childLabel(active, activeIndex)}</span>
        <span className="v3-switch-count">{active.selected.length} chosen</span>
        <ChevronDown className="v3-switch-chevron" size={18} aria-hidden="true" />
      </button>
      {open && (
        <ul className="v3-switch-menu" role="listbox" aria-label="Switch child" ref={listRef} onKeyDown={onListKey}>
          {children.map((item, index) => {
            const on = item.id === activeId;
            return (
              <li
                key={item.id}
                role="option"
                aria-selected={on}
                tabIndex={-1}
                className={`v3-switch-option ${on ? 'is-active' : ''}`}
                onClick={() => choose(item.id)}
                onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); choose(item.id); } }}
                onMouseEnter={() => setFocusIndex(index)}
              >
                <span className="v3-switch-initial" aria-hidden="true">{childLabel(item, index).charAt(0)}</span>
                <span className="v3-switch-text">
                  <strong>{childLabel(item, index)}</strong>
                  <small>{item.campus === 'chaofah' ? 'Chaofah City' : 'Cherngtalay'} · {formatGrade(item.grade)}</small>
                </span>
                <span className="v3-switch-badge">{item.selected.length}</span>
                <span className="v3-switch-tick" aria-hidden="true">{on && <Check size={16} />}</span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function WeekPanel({ child, label, allChildren, onSwitch, selected, pricing, onRemove, onChecklist, onClose }: WeekProps) {
  const shownDays = weekdays.filter((day) => day !== 'saturday' || selected.some((item) => item.sessions.some((s) => s.day === 'saturday')));
  return (
    <div className="v2-week">
      <div className="v2-week-head">
        <p className="v2-eyebrow">Wish list · {CAMPUS_LABEL[child.campus]} · {formatGrade(child.grade)}</p>
        <button className="v2-sheet-close" onClick={onClose}>Close<X size={16} /></button>
      </div>
      {allChildren.length > 1 ? (
        <ChildSwitcher children={allChildren} activeId={child.id} onSwitch={onSwitch} />
      ) : (
        <p className="v3-week-child">{label}</p>
      )}
      <ol className="v2-week-days">
        {shownDays.map((day) => {
          const items = selected
            .flatMap((activity) => activity.sessions.filter((s) => s.day === day).map((session) => ({ activity, session })))
            .sort((a, b) => a.session.startMinutes - b.session.startMinutes);
          return (
            <li key={day}>
              <span className="v2-week-day">{DAY_SHORT[day]}</span>
              <div className="v2-week-items">
                {items.length ? items.map(({ activity, session }) => (
                  <div key={activity.key} className={`v2-week-item ${selected.some((other) => other.key !== activity.key && activitiesConflict(activity, other)) ? 'is-clash' : ''}`}>
                    <span>{session.start}</span>
                    <strong>{cleanTitle(activity.title).main}{selected.some((other) => other.key !== activity.key && activitiesConflict(activity, other)) && <em className="v3-week-clash"><AlertTriangle size={12} aria-hidden="true" />Clash</em>}</strong>
                    <button onClick={() => onRemove(activity)} aria-label={`Remove ${activity.title}`}><X size={14} /></button>
                  </div>
                )) : <span className="v2-week-free">Free</span>}
              </div>
            </li>
          );
        })}
      </ol>
      <dl className="v2-week-fees">
        <div><dt>Included HeadStart ECAs</dt><dd>{pricing.freeCount} of {pricing.free} used</dd></div>
        {pricing.extraCount > 0 && <div><dt>Extra HeadStart ECAs ({pricing.extraCount})</dt><dd>{pricing.extraCost === null ? 'Fee TBC' : thb(pricing.extraCost)}</dd></div>}
        {pricing.paidCost > 0 && <div><dt>Fee-paid activities</dt><dd>{thb(pricing.paidCost)}</dd></div>}
        <div className="v2-week-total"><dt>Estimated total · {TERM_LABEL[TERM]}</dt><dd>{thb(pricing.total)}{pricing.extraUnknown ? ' + TBC' : ''}</dd></div>
      </dl>
      <div className="v3-step4">
        <span className="v3-num" aria-hidden="true">4</span>
        <p><strong>Happy with your choices?</strong> Open your wish list.</p>
      </div>
      <button className="v2-btn is-gold is-wide" onClick={onChecklist} disabled={!selected.length}><ClipboardList size={17} />Wish list</button>
      <p className="v2-week-note">This is a wish list only. All ECA bookings are made in the Engage Parent Portal.</p>
    </div>
  );
}

/**
 * Print only the checklist: copy it into a hidden iframe with the app + font stylesheets,
 * add a small school header, print that, then remove the iframe. The rest of the page never prints.
 */
function printChecklist(node: HTMLElement | null) {
  if (!node) return;
  const sheets = Array.from(document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]'))
    .map((link) => link.href)
    .filter((href) => /eca-planner|fonts\.googleapis/.test(href));
  const printed = new Intl.DateTimeFormat('en-GB', { dateStyle: 'long' }).format(new Date());
  const frame = document.createElement('iframe');
  frame.setAttribute('aria-hidden', 'true');
  frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden;';
  document.body.appendChild(frame);
  const doc = frame.contentDocument!;
  doc.open();
  doc.write(`<!doctype html><html lang="en"><head><meta charset="utf-8"><title>ECA wish list</title>
${sheets.map((href) => `<link rel="stylesheet" href="${href.replace(/["<>]/g, encodeURIComponent)}">`).join('')}
<style>
  @page { size: A4; margin: 14mm; }
  * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  body { margin: 0; background: #fff; }
  .print-head { display: flex; justify-content: space-between; align-items: flex-end; gap: 12px; padding-bottom: 8px; margin-bottom: 18px; border-bottom: 3px solid #f0b323; font-family: "Montserrat", sans-serif; color: #003057; }
  .print-head strong { font-size: 15px; }
  .print-head span { font-family: "Open Sans", sans-serif; font-size: 11px; color: #64748b; }
  .print-foot { margin-top: 18px; font-family: "Open Sans", sans-serif; font-size: 11px; color: #64748b; }
  #hs-eca-planner .no-print, #hs-eca-planner .v2-week-note { display: none !important; }
  #hs-eca-planner .v2-checklist-head { padding: 0; background: none; }
  #hs-eca-planner .v2-checklist-child { break-inside: avoid; }
  #hs-eca-planner .v2-checklist-child + .v2-checklist-child { break-before: page; }
  #hs-eca-planner .v2-checklist-child > ul { display: none !important; }
  #hs-eca-planner .v5-print-only { display: table !important; }
  #hs-eca-planner .v5-checklist-intro, #hs-eca-planner .v2-eyebrow { display: none !important; }
  #hs-eca-planner .v2-checklist-child li { grid-template-columns: minmax(0, 1fr) 170px 100px !important; }
  #hs-eca-planner .v2-checklist-child li > span:nth-child(2) { grid-column: auto !important; padding-left: 0 !important; font-size: .85rem; }
  #hs-eca-planner .v2-checklist-child li > span:last-child { grid-column: auto !important; grid-row: auto !important; }
  #hs-eca-planner li.is-done .v2-check { background: #f0b323; border-color: #f0b323; color: #003057; }
</style></head><body>
<div class="print-head"><strong>HeadStart International School Phuket · ECA wish list</strong><span>Printed ${printed}</span></div>
<div id="hs-eca-planner">${node.outerHTML}</div>
<p class="print-foot">This is a wish list only. All ECA bookings must be made through your Engage Parent Portal.</p>
</body></html>`);
  doc.close();
  let done = false;
  const go = () => {
    if (done) return;
    done = true;
    frame.contentWindow?.focus();
    frame.contentWindow?.print();
    setTimeout(() => frame.remove(), 1000);
  };
  // Give the stylesheets and fonts a moment to load before printing.
  frame.onload = () => setTimeout(go, 300);
  setTimeout(go, 1500);
}

/** What kind of ECA this is, for the printed timetable's "ECA Type" column. */
function ecaType(activity: Activity, price: number | null): string {
  if (isSpecialKind(activity.kind)) return 'School assigned ECA';
  if (activity.quotaBased) return price === 0 ? 'Included HeadStart ECA' : 'Extra HeadStart ECA';
  if (activity.kind === 'academy') return 'HeadStart Academy';
  if (activity.kind === 'external') return 'Outside provider';
  return 'HeadStart fee-paid ECA';
}

/**
 * Printed wish list: a week timetable (ECA team feedback, 11 Dec 2026). A header row plus 15 rows
 * (Monday to Friday × the three ECA times), columns Day · Timeslot · Activity · ECA Type · Price.
 * Hidden on screen; only the print copy shows it.
 */
function PrintTimetable({ items, selectedKeys }: { items: Activity[]; selectedKeys: string[] }) {
  const rows = buildTimetable(items);
  return (
    <table className="v5-timetable v5-print-only">
      <thead><tr><th>Day</th><th>Timeslot</th><th>Activity</th><th>ECA Type</th><th>Price</th></tr></thead>
      <tbody>
        {rows.map((row, index) => {
          const firstOfDay = index === 0 || rows[index - 1].day !== row.day;
          const span = rows.filter((other) => other.day === row.day).length;
          const cell = (pick: (entry: (typeof row.entries)[number]) => string) => row.entries.length
            ? row.entries.map((entry, i) => <span key={i}>{pick(entry)}</span>) : null;
          return (
            <tr key={`${row.day}-${row.slot ?? index}`} className={`${firstOfDay ? 'is-day-start' : ''} ${row.entries.length ? '' : 'is-empty'}`}>
              {firstOfDay && <th scope="rowgroup" rowSpan={span}>{DAY_LABEL[row.day]}</th>}
              <td className="is-time">{row.entries.length ? cell((entry) => `${entry.session.start}–${entry.session.end}`) : row.slot ? SLOT_LABEL[row.slot] : ''}</td>
              <td>{cell((entry) => cleanTitle(entry.activity.title).main)}</td>
              <td>{cell((entry) => ecaType(entry.activity, priceFor(entry.activity, selectedKeys)))}</td>
              <td className="is-price">{cell((entry) => priceLabel(priceFor(entry.activity, selectedKeys)))}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

function Checklist({ children, onBack }: { children: Child[]; onBack: () => void }) {
  const sectionRef = useRef<HTMLElement>(null);
  const [done, setDone] = useState<string[]>([]);
  return (
    <section className="v2-checklist" ref={sectionRef}>
      <div className="v2-checklist-head">
        <div>
          <p className="v2-eyebrow">Your wish list</p>
          <div className="v3-heading-bordered"><h2>Wish list</h2></div>
          <p className="v5-checklist-intro">Use this list when you book in the Engage Parent Portal.<strong>Places are first come, first served.</strong></p>
        </div>
        <div className="v2-checklist-actions no-print">
          <button className="v2-btn is-outline" onClick={onBack}><span className="v5-wide-only">Back to activities</span><span className="v5-narrow-only">Back</span></button>
          <button className="v2-btn is-outline" onClick={() => printChecklist(sectionRef.current)}><Printer size={16} />Print</button>
          <a className="v2-btn is-gold" href={PARENT_PORTAL} target="_blank" rel="noreferrer">Open Engage<ExternalLink size={16} /></a>
        </div>
      </div>
      {children.map((child, index) => {
        const items = child.selected.map((key) => activitiesByKey.get(key)).filter((item): item is Activity => Boolean(item));
        if (!items.length) return null;
        const pricing = pricingFor(items, child.campus);
        return (
          <div key={child.id} className="v2-checklist-child">
            <h3>{childLabel(child, index)} <span>{CAMPUS_LABEL[child.campus]} · {formatGrade(child.grade)}</span></h3>
            <ul>
              {items.map((activity) => {
                const id = `${child.id}:${activity.key}`;
                const checked = done.includes(id);
                return (
                  <li key={id} className={checked ? 'is-done' : ''}>
                    <label>
                      <input type="checkbox" checked={checked} onChange={() => setDone(checked ? done.filter((item) => item !== id) : [...done, id])} />
                      <span className="v2-check" aria-hidden="true"><Check size={14} /></span>
                      <span className="v2-checklist-title">
                        {activity.title}
                        {items.some((other) => other.key !== activity.key && activitiesConflict(activity, other)) && (
                          <em className="v3-checklist-clash"><AlertTriangle size={13} aria-hidden="true" />Clashes with {items.filter((other) => other.key !== activity.key && activitiesConflict(activity, other)).map((other) => cleanTitle(other.title).main).join(' and ')}: pick one</em>
                        )}
                      </span>
                    </label>
                    <span>{activity.sessions.map((s) => `${DAY_SHORT[s.day]} ${s.start}–${s.end}`).join(', ')}</span>
                    <span>{priceLabel(priceFor(activity, child.selected))}</span>
                  </li>
                );
              })}
            </ul>
            <PrintTimetable items={items} selectedKeys={child.selected} />
            <p className="v2-checklist-total">Estimated total · {TERM_LABEL[TERM]}: <strong>{thb(pricing.total)}{pricing.extraUnknown ? ' + TBC' : ''}</strong></p>
          </div>
        );
      })}
      <p className="v2-week-note">Need the rules on included ECAs and fees? <a href={ECA_RULES} target="_blank" rel="noreferrer">Read the ECA rules</a>.</p>
    </section>
  );
}
