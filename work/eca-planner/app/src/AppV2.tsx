import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle, Check, ChevronDown, ClipboardList, Clock, ExternalLink, MapPin, Plus, Printer, Search, Trash2, Users, X,
} from 'lucide-react';
import catalogJson from './data/activities.generated.json';
import { activitiesConflict, calculateChildPricing, formatGrade, getEffectivePrice, isSpecialKind } from './lib/planner';
import { grades, weekdays, type Activity, type Campus, type CatalogSnapshot, type Grade, type Weekday } from './types';
import './v2.css';

const catalog = catalogJson as CatalogSnapshot;
const PARENT_PORTAL = 'https://headstartphuket.com/en/parent-portal';
const ECA_RULES = 'https://headstartphuket.com/downloads/2929';
const STORAGE_KEY = 'hs-eca-planner:v2-mockup';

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

interface Child { id: string; name: string; campus: Campus; grade: Grade; selected: string[]; showAssigned: boolean }
interface State { children: Child[]; activeId: string }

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

const activitiesByKey = new Map(catalog.activities.map((activity) => [activity.key, activity]));
const childLabel = (child: Child, index: number) => child.name.trim() || `Child ${index + 1}`;

export default function AppV2() {
  const [state, setState] = useState<State>(loadState);
  const [interests, setInterests] = useState<Interest[]>([]);
  const [cost, setCost] = useState<'all' | 'included' | 'paid'>('all');
  const [days, setDays] = useState<Weekday[]>([]);
  const [search, setSearch] = useState('');
  const [hideClashes, setHideClashes] = useState(false);
  const [view, setView] = useState<'browse' | 'checklist'>('browse');
  const [weekOpen, setWeekOpen] = useState(false);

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

  const selected = child.selected.map((key) => activitiesByKey.get(key)).filter((item): item is Activity => Boolean(item));
  const pricing = calculateChildPricing(selected);

  const eligible = useMemo(() => catalog.activities.filter((activity) =>
    activity.campus === child.campus
    && activity.grades.includes(child.grade)
    && activity.sessions.length > 0
    && (child.showAssigned || !isSpecialKind(activity.kind))), [child.campus, child.grade, child.showAssigned]);

  const interestCounts = useMemo(() => {
    const counts = new Map<Interest, number>();
    eligible.forEach((activity) => counts.set(interestOf(activity), (counts.get(interestOf(activity)) ?? 0) + 1));
    return counts;
  }, [eligible]);

  const filtered = eligible.filter((activity) => {
    if (interests.length && !interests.includes(interestOf(activity))) return false;
    if (cost === 'included' && !activity.quotaBased) return false;
    if (cost === 'paid' && activity.quotaBased) return false;
    if (days.length && !activity.sessions.some((session) => days.includes(session.day))) return false;
    if (search.trim()) {
      const needle = search.trim().toLowerCase();
      if (![activity.title, activity.teacher ?? '', activity.location ?? ''].some((text) => text.toLowerCase().includes(needle))) return false;
    }
    if (hideClashes && !child.selected.includes(activity.key) && selected.some((item) => activitiesConflict(activity, item))) return false;
    return true;
  });

  const dayGroups = weekdays
    .filter((day) => !days.length || days.includes(day))
    .map((day) => ({
      day,
      items: filtered
        .filter((activity) => activity.sessions.some((session) => session.day === day))
        .sort((a, b) => (a.sessions.find((s) => s.day === day)!.startMinutes - b.sessions.find((s) => s.day === day)!.startMinutes) || a.title.localeCompare(b.title)),
    }))
    .filter((group) => group.items.length);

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
      return { children, activeId: children[0].id };
    });
  }

  const toggleIn = <T,>(list: T[], value: T) => (list.includes(value) ? list.filter((item) => item !== value) : [...list, value]);
  const filtersActive = interests.length || cost !== 'all' || days.length || search || hideClashes;
  const updated = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(catalog.meta.generatedAt));

  const week = (
    <WeekPanel
      child={child}
      label={childLabel(child, activeIndex)}
      selected={selected}
      pricing={pricing}
      onRemove={toggle}
      onChecklist={() => { setView('checklist'); setWeekOpen(false); }}
      onClose={() => setWeekOpen(false)}
    />
  );

  if (view === 'checklist') {
    return (
      <div className="v2">
        <Checklist children={state.children} onBack={() => setView('browse')} />
      </div>
    );
  }

  return (
    <div className="v2">
      <section className="v2-finder" aria-label="Who are you planning for?">
        <div className="v2-child-tabs" role="tablist">
          {state.children.map((item, index) => (
            <button
              key={item.id}
              role="tab"
              aria-selected={item.id === child.id}
              className={`v2-child-tab ${item.id === child.id ? 'is-active' : ''}`}
              onClick={() => setState((current) => ({ ...current, activeId: item.id }))}
            >
              <Users size={15} />{childLabel(item, index)}
              {item.selected.length > 0 && <span className="v2-count">{item.selected.length}</span>}
            </button>
          ))}
          <button className="v2-child-tab is-add" onClick={addChild}><Plus size={15} />Add another child</button>
        </div>

        <div className="v2-finder-fields">
          <label className="v2-field">
            <span>Name <em>(optional)</em></span>
            <input value={child.name} maxLength={30} placeholder={`Child ${activeIndex + 1}`} onChange={(event) => updateChild({ name: event.target.value })} />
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
            <span>Year group</span>
            <span className="v2-select">
              <select value={child.grade} onChange={(event) => updateChild({ grade: event.target.value as Grade, selected: [] })}>
                {grades.map((grade) => <option key={grade} value={grade}>{formatGrade(grade)}</option>)}
              </select>
              <ChevronDown size={16} />
            </span>
          </label>
          {state.children.length > 1 && (
            <button className="v2-icon-button" onClick={() => removeChild(child.id)} aria-label={`Remove ${childLabel(child, activeIndex)}`}><Trash2 size={17} /></button>
          )}
        </div>
        <p className="v2-fresh">
          <span className="v2-dot" aria-hidden="true" />
          Activity list updated {updated} from the school's ECA list · Places aren't guaranteed until you book in Engage.
        </p>
      </section>

      <section className="v2-filters" aria-label="Filter activities">
        <div className="v2-filter-row">
          <span className="v2-filter-label">Interests</span>
          <div className="v2-chips">
            {INTERESTS.filter((item) => interestCounts.get(item.id)).map((item) => (
              <button key={item.id} className={`v2-chip ${interests.includes(item.id) ? 'is-on' : ''}`} aria-pressed={interests.includes(item.id)} onClick={() => setInterests(toggleIn(interests, item.id))}>
                {item.label}<span>{interestCounts.get(item.id)}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="v2-filter-row">
          <span className="v2-filter-label">Days</span>
          <div className="v2-chips">
            {weekdays.map((day) => (
              <button key={day} className={`v2-chip is-day ${days.includes(day) ? 'is-on' : ''}`} aria-pressed={days.includes(day)} onClick={() => setDays(toggleIn(days, day))}>{DAY_SHORT[day]}</button>
            ))}
          </div>
          <span className="v2-filter-label">Cost</span>
          <div className="v2-segment is-small" role="radiogroup" aria-label="Cost">
            {([['all', 'All'], ['included', 'Included'], ['paid', 'Paid']] as const).map(([value, label]) => (
              <button key={value} role="radio" aria-checked={cost === value} className={cost === value ? 'is-on' : ''} onClick={() => setCost(value)}>{label}</button>
            ))}
          </div>
        </div>
        <div className="v2-filter-row">
          <label className="v2-search"><Search size={17} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search activity, coach or place" /></label>
          <label className="v2-toggle"><input type="checkbox" checked={hideClashes} onChange={(event) => setHideClashes(event.target.checked)} /><span />Hide clashes with my choices</label>
          <label className="v2-toggle"><input type="checkbox" checked={child.showAssigned} onChange={(event) => updateChild({ showAssigned: event.target.checked })} /><span />Show school-assigned programmes</label>
          {filtersActive ? <button className="v2-link" onClick={() => { setInterests([]); setCost('all'); setDays([]); setSearch(''); setHideClashes(false); }}>Clear filters</button> : null}
        </div>
      </section>

      <div className="v2-layout">
        <main className="v2-results" aria-live="polite">
          <p className="v2-result-count"><strong>{filtered.length}</strong> of {eligible.length} activities for {CAMPUS_LABEL[child.campus]}, {formatGrade(child.grade)}</p>
          {dayGroups.length ? dayGroups.map((group) => (
            <section key={group.day} className="v2-day">
              <h3 className="v2-day-heading">{DAY_LABEL[group.day]}<span>{group.items.length}</span></h3>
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
                      price={getEffectivePrice(activity, isSelected ? child.selected : [...child.selected, activity.key])}
                      onToggle={() => toggle(activity)}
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
          <span><strong>{selected.length}</strong> chosen · <strong>{thb(pricing.total)}</strong></span>
          <span className="v2-bottom-cta">View week<ChevronDown size={16} /></span>
        </button>
      </div>
      {weekOpen && <div className="v2-sheet" role="dialog" aria-modal="true" aria-label="My week" onMouseDown={(event) => event.target === event.currentTarget && setWeekOpen(false)}>{week}</div>}
    </div>
  );
}

interface CardProps { activity: Activity; day: Weekday; selected: boolean; clashes: Activity[]; price: number; onToggle: () => void }
function ActivityCardV2({ activity, day, selected, clashes, price, onToggle }: CardProps) {
  const [open, setOpen] = useState(false);
  const { main, detail } = cleanTitle(activity.title);
  const session = activity.sessions.find((item) => item.day === day)!;
  const otherDays = activity.sessions.filter((item) => item.day !== day);
  const included = price === 0;
  return (
    <article className={`v2-card ${selected ? 'is-selected' : ''} ${clashes.length ? 'is-clash' : ''}`}>
      <div className="v2-card-top">
        <span className="v2-tag">{interestLabel(interestOf(activity))}</span>
        <span className={`v2-price ${included ? 'is-included' : ''}`}>{included ? 'Included' : thb(price)}</span>
      </div>
      <h4 className="v2-card-title">{main}</h4>
      {detail && <p className="v2-card-detail">{detail}</p>}
      <ul className="v2-meta">
        <li><Clock size={15} />{DAY_SHORT[day]} {session.start}–{session.end}{otherDays.length ? ` + ${otherDays.map((item) => DAY_SHORT[item.day]).join(', ')}` : ''}</li>
        {activity.location && <li><MapPin size={15} />{activity.offCampus ? 'Off campus · ' : ''}{activity.location}</li>}
      </ul>
      {activity.invitationOnly && <p className="v2-flag">By invitation or selection</p>}
      {clashes.length > 0 && <p className="v2-clash"><AlertTriangle size={15} />Clashes with {cleanTitle(clashes[0].title).main}</p>}
      {open && (
        <dl className="v2-more">
          {activity.teacher && <><dt>Teacher / coach</dt><dd>{activity.teacher}</dd></>}
          {activity.capacityMax !== null && <><dt>Group size</dt><dd>{activity.capacityMin}–{activity.capacityMax}</dd></>}
          <dt>Listed as</dt><dd>{activity.title}</dd>
        </dl>
      )}
      <div className="v2-card-actions">
        <button className="v2-link" onClick={() => setOpen(!open)} aria-expanded={open}>{open ? 'Less' : 'More details'}</button>
        <button className={`v2-btn ${selected ? 'is-gold' : ''}`} onClick={onToggle} aria-pressed={selected}>
          {selected ? <><Check size={16} />Added</> : <><Plus size={16} />Add to plan</>}
        </button>
      </div>
    </article>
  );
}

interface WeekProps {
  child: Child; label: string; selected: Activity[]; pricing: ReturnType<typeof calculateChildPricing>;
  onRemove: (activity: Activity) => void; onChecklist: () => void; onClose: () => void;
}
function WeekPanel({ child, label, selected, pricing, onRemove, onChecklist, onClose }: WeekProps) {
  const shownDays = weekdays.filter((day) => day !== 'saturday' || selected.some((item) => item.sessions.some((s) => s.day === 'saturday')));
  return (
    <div className="v2-week">
      <div className="v2-week-head">
        <div>
          <p className="v2-eyebrow">{CAMPUS_LABEL[child.campus]} · {formatGrade(child.grade)}</p>
          <h3>{label}'s week</h3>
        </div>
        <button className="v2-sheet-close" onClick={onClose}>Close<X size={16} /></button>
      </div>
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
                  <div key={activity.key} className="v2-week-item">
                    <span>{session.start}</span>
                    <strong>{cleanTitle(activity.title).main}</strong>
                    <button onClick={() => onRemove(activity)} aria-label={`Remove ${activity.title}`}><X size={14} /></button>
                  </div>
                )) : <span className="v2-week-free">Free</span>}
              </div>
            </li>
          );
        })}
      </ol>
      <dl className="v2-week-fees">
        <div><dt>Included HeadStart ECAs</dt><dd>{pricing.freeCount} of 2 used</dd></div>
        {pricing.extraCount > 0 && <div><dt>Extra HeadStart ECAs</dt><dd>{thb(pricing.extraCost)}</dd></div>}
        {pricing.paidCost > 0 && <div><dt>Fee-paid activities</dt><dd>{thb(pricing.paidCost)}</dd></div>}
        <div className="v2-week-total"><dt>Estimated total per term</dt><dd>{thb(pricing.total)}</dd></div>
      </dl>
      <button className="v2-btn is-gold is-wide" onClick={onChecklist} disabled={!selected.length}><ClipboardList size={17} />Booking checklist</button>
      <p className="v2-week-note">This is a plan only. Book every activity in Engage.</p>
    </div>
  );
}

function Checklist({ children, onBack }: { children: Child[]; onBack: () => void }) {
  const [done, setDone] = useState<string[]>([]);
  return (
    <section className="v2-checklist">
      <div className="v2-checklist-head">
        <div>
          <p className="v2-eyebrow">Ready to book</p>
          <h2 className="v2-heading">Booking checklist</h2>
          <p>Open Engage in another tab and tick each activity off as you book it. Places are first come, first served.</p>
        </div>
        <div className="v2-checklist-actions no-print">
          <button className="v2-btn is-outline" onClick={onBack}>Back to activities</button>
          <button className="v2-btn is-outline" onClick={() => window.print()}><Printer size={16} />Print</button>
          <a className="v2-btn is-gold" href={PARENT_PORTAL} target="_blank" rel="noreferrer">Open Engage<ExternalLink size={16} /></a>
        </div>
      </div>
      {children.map((child, index) => {
        const items = child.selected.map((key) => activitiesByKey.get(key)).filter((item): item is Activity => Boolean(item));
        if (!items.length) return null;
        const pricing = calculateChildPricing(items);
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
                      <span className="v2-checklist-title">{activity.title}</span>
                    </label>
                    <span>{activity.sessions.map((s) => `${DAY_SHORT[s.day]} ${s.start}–${s.end}`).join(', ')}</span>
                    <span>{getEffectivePrice(activity, child.selected) === 0 ? 'Included' : thb(getEffectivePrice(activity, child.selected))}</span>
                  </li>
                );
              })}
            </ul>
            <p className="v2-checklist-total">Estimated total per term: <strong>{thb(pricing.total)}</strong></p>
          </div>
        );
      })}
      <p className="v2-week-note">Need the rules on included ECAs and fees? <a href={ECA_RULES} target="_blank" rel="noreferrer">Read the ECA rules</a>.</p>
    </section>
  );
}
