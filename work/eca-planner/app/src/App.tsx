import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft, CalendarRange, CheckCircle2, ChevronRight, CircleDollarSign, Download, ExternalLink,
  Filter, Heart, LockKeyhole, Menu, Pencil, Plus, Printer, RefreshCw, Search, Share2, Trash2, UsersRound,
} from 'lucide-react';
import catalogJson from './data/activities.generated.json';
import { ActivityCard, formatThb } from './components/ActivityCard';
import { ChildEditor } from './components/ChildEditor';
import { SelectionReview } from './components/SelectionReview';
import { Summary } from './components/Summary';
import { dictionaries, languageNames, numberLocales, translate, type TranslationKey } from './i18n';
import { buildReviewIssues, getActiveSelections, getMaterialChangesSince } from './lib/catalog-review';
import {
  activityMatchesCategory, activityMatchesTime, activityOccursOn, calculateChildPricing, formatGrade,
  getConflicts, isEligibleForChild, sortActivitiesForDay,
} from './lib/planner';
import { clearState, loadState, saveState } from './lib/storage';
import {
  otherWorldLocales, primaryLocales, weekdays, type Activity, type CatalogSnapshot, type CategoryFilter, type ChildProfile,
  type Locale, type PlannerState, type TimeFilter, type Weekday,
} from './types';
import './styles.css';

const catalog = catalogJson as CatalogSnapshot;
const legacyCatalogRevision = catalog.changeHistory[0]?.fromRevision ?? catalog.previousRevision;
const PARENT_PORTAL = 'https://headstartphuket.com/en/parent-portal';
const APP_URL = 'https://headstart.dnx.team/eca-picker/';
const languageFlags: Record<Locale, string> = {
  en: '🇬🇧', ru: '🇷🇺', zh: '🇨🇳', fr: '🇫🇷', th: '🇹🇭', es: '🇪🇸', de: '🇩🇪',
  tlh: '⚔️', qya: '🍃', pirate: '🏴‍☠️', la: '🏛️', hv: '🐉',
};

type View = 'children' | 'planner' | 'summary';

export default function App() {
  const [state, setState] = useState<PlannerState>(() => loadState(catalog.revision, legacyCatalogRevision));
  const [view, setView] = useState<View>('children');
  const [editingChild, setEditingChild] = useState<ChildProfile | null | undefined>();
  const [conflict, setConflict] = useState<{ target: Activity; conflicts: Activity[] } | null>(null);
  const [day, setDay] = useState<Weekday | 'all'>('all');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<CategoryFilter>('all');
  const [time, setTime] = useState<TimeFilter>('all');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [notice, setNotice] = useState('');
  const summaryRef = useRef<HTMLDivElement>(null);

  const locale = state.locale;
  const t = (key: TranslationKey) => translate(locale, key);
  const activitiesById = useMemo(() => new Map(catalog.activities.map((activity) => [activity.key, activity])), []);
  const retiredById = useMemo(() => new Map(catalog.retiredActivities.map((entry) => [entry.activity.key, entry])), []);
  const changesById = useMemo(() => getMaterialChangesSince(catalog, state.catalogRevision), [state.catalogRevision]);
  const reviewIssuesByChild = useMemo(() => new Map(state.children.map((child) => [
    child.id, buildReviewIssues(child, activitiesById, retiredById, changesById),
  ])), [activitiesById, changesById, retiredById, state.children]);
  const activeChild = state.children.find((child) => child.id === state.activeChildId) ?? state.children[0] ?? null;

  useEffect(() => {
    saveState(state);
    document.documentElement.lang = locale;
  }, [state, locale]);

  const eligibleActivities = useMemo(() => {
    if (!activeChild) return [];
    const query = search.trim().toLocaleLowerCase(locale);
    return catalog.activities.filter((activity) => {
      if (!isEligibleForChild(activity, activeChild)) return false;
      if (!activityMatchesCategory(activity, category) || !activityMatchesTime(activity, time) || !activityOccursOn(activity, day)) return false;
      if (!query) return true;
      return [activity.title, activity.teacher, activity.location, activity.section]
        .filter(Boolean).some((value) => value!.toLocaleLowerCase(locale).includes(query));
    });
  }, [activeChild, category, day, locale, search, time]);

  const selectedActivities = activeChild ? getActiveSelections(activeChild, activitiesById) : [];
  const activeReviewIssues = activeChild ? reviewIssuesByChild.get(activeChild.id) ?? [] : [];
  const activePricing = calculateChildPricing(selectedActivities);

  function updateState(update: (current: PlannerState) => PlannerState) {
    setState((current) => update(current));
  }

  function saveChild(child: ChildProfile) {
    const nextChild = child;
    updateState((current) => {
      const exists = current.children.some((item) => item.id === nextChild.id);
      return {
        ...current,
        children: exists ? current.children.map((item) => item.id === nextChild.id ? nextChild : item) : [...current.children, nextChild],
        activeChildId: nextChild.id,
      };
    });
    setEditingChild(undefined);
    setView('planner');
  }

  function removeChild(child: ChildProfile) {
    if (!window.confirm(t('deleteConfirm'))) return;
    updateState((current) => {
      const children = current.children.filter((item) => item.id !== child.id);
      return { ...current, children, activeChildId: children[0]?.id ?? null };
    });
  }

  function openPlanner(childId: string) {
    updateState((current) => ({ ...current, activeChildId: childId }));
    setDay('all');
    setView('planner');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function toggleActivity(activity: Activity) {
    if (!activeChild) return;
    const selected = activeChild.selectedActivityIds.includes(activity.key);
    if (selected) {
      changeSelections(activeChild.id, activeChild.selectedActivityIds.filter((id) => id !== activity.key));
      return;
    }
    const conflicts = getConflicts(activity, selectedActivities);
    if (conflicts.length) {
      setConflict({ target: activity, conflicts });
      return;
    }
    changeSelections(activeChild.id, [...activeChild.selectedActivityIds, activity.key]);
    showNotice(t('selectionSaved'));
  }

  function changeSelections(childId: string, selectedActivityIds: string[]) {
    updateState((current) => ({
      ...current,
      children: current.children.map((child) => child.id === childId ? { ...child, selectedActivityIds } : child),
    }));
  }

  function removeSelection(childId: string, activityId: string) {
    const child = state.children.find((item) => item.id === childId);
    if (!child) return;
    changeSelections(childId, child.selectedActivityIds.filter((id) => id !== activityId));
  }

  function findReplacement(childId: string, replacementDay: Weekday | null) {
    updateState((current) => ({ ...current, activeChildId: childId }));
    setDay(replacementDay ?? 'all');
    setSearch('');
    setCategory('all');
    setTime('all');
    setView('planner');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function markChangesReviewed() {
    updateState((current) => ({ ...current, catalogRevision: catalog.revision }));
    showNotice(t('changesReviewed'));
  }

  function acknowledgeAnnouncement(openSummary: boolean) {
    updateState((current) => ({ ...current, announcementRevisionSeen: catalog.revision }));
    if (openSummary && state.children.length) {
      setView('summary');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  function replaceConflicts() {
    if (!activeChild || !conflict) return;
    const conflictIds = new Set(conflict.conflicts.map((activity) => activity.key));
    changeSelections(activeChild.id, [...activeChild.selectedActivityIds.filter((id) => !conflictIds.has(id)), conflict.target.key]);
    setConflict(null);
    showNotice(t('selectionSaved'));
  }

  function showNotice(message: string) {
    setNotice(message);
    window.setTimeout(() => setNotice(''), 2600);
  }

  function resetAll() {
    if (!window.confirm(t('resetConfirm'))) return;
    setState(clearState(catalog.revision));
    setView('children');
  }

  async function downloadPng() {
    if (!summaryRef.current) return;
    const { toBlob } = await import('html-to-image');
    summaryRef.current.classList.add('is-exporting-png');
    let blob: Blob | null;
    try {
      blob = await toBlob(summaryRef.current, { backgroundColor: '#fbf8f1', pixelRatio: 2 });
    } finally {
      summaryRef.current.classList.remove('is-exporting-png');
    }
    if (!blob) return;
    const link = document.createElement('a');
    link.download = 'headstart-eca-plan.png';
    link.href = URL.createObjectURL(blob);
    link.click();
    URL.revokeObjectURL(link.href);
  }

  async function sharePlan() {
    if (navigator.share) {
      await navigator.share({ title: 'HeadStart ECA Picker', text: t('unofficial'), url: APP_URL }).catch(() => undefined);
    } else {
      await navigator.clipboard?.writeText(APP_URL);
      showNotice(APP_URL);
    }
  }

  const daysToRender = day === 'all' ? weekdays : [day];
  const showCatalogAnnouncement = state.children.length > 0 && state.announcementRevisionSeen !== catalog.revision;
  const updateDate = new Intl.DateTimeFormat(numberLocales[locale], { dateStyle: 'medium' }).format(new Date(catalog.meta.generatedAt));
  const updateMessage = formatTemplate(t('catalogUpdateBody'), {
    date: updateDate,
    added: catalog.changeSummary.added,
    restored: catalog.changeSummary.restored ?? 0,
    retired: catalog.changeSummary.retired,
    changed: catalog.changeSummary.changed,
    schedules: catalog.changeSummary.scheduleChanges,
    fees: catalog.changeSummary.feeChanges,
  });

  return (
    <div className="app-shell">
      <header className="site-header no-print">
        <button className="brand" type="button" onClick={() => setView('children')} aria-label={t('children')}>
                    <span><strong>{t('appTitle')}</strong><small>{t('subtitle')}</small></span>
        </button>
        <nav className="desktop-nav" aria-label="Primary">
          <button className={view === 'children' ? 'active' : ''} onClick={() => setView('children')}>{t('children')}</button>
          <button className={view === 'planner' ? 'active' : ''} disabled={!activeChild} onClick={() => activeChild && setView('planner')}>{t('planner')}</button>
          <button className={view === 'summary' ? 'active' : ''} disabled={!state.children.length} onClick={() => setView('summary')}>{t('summary')}</button>
        </nav>
      </header>

      {view === 'children' && (
        <main>
          <section className="hero">
            <div className="hero-copy">
              <p className="eyebrow">HeadStart · Term 1 2026–2027</p>
              <h1>{t('appTitle')}</h1>
              <p className="hero-lead">{t('quotaExplanation')}</p>
              <div className="hero-actions">
                <button className="button button-primary" onClick={() => setEditingChild(null)}><Plus size={19} />{t('addChild')}</button>
                <a className="button button-outline" href={PARENT_PORTAL} target="_blank" rel="noreferrer">{t('parentPortal')}<ExternalLink size={17} /></a>
                <a className="button button-quiet" href="https://headstartphuket.com/downloads/2929" target="_blank" rel="noreferrer">ECA rules<ExternalLink size={17} /></a>
              </div>
            </div>
            <div className="dates-card">
              <div className="date-icon"><CalendarRange size={25} /></div>
              <div><p className="eyebrow">{t('bookingDates')}</p><strong>{t('bookingWindow')}</strong><span>{t('ecaStarts')}</span></div>
            </div>
          </section>

          <section className="disclaimer-strip"><LockKeyhole size={22} /><div><strong>Bookings are made in Engage</strong><p>{t('bookingOnly')}</p></div></section>

          {showCatalogAnnouncement && (
            <section className="catalog-update-banner content-width" role="status">
              <div className="catalog-update-icon"><RefreshCw size={22} /></div>
              <div className="catalog-update-copy"><h2>{t('catalogUpdateTitle')}</h2><p>{updateMessage}</p></div>
              <div className="catalog-update-actions no-print">
                <button className="button button-primary" type="button" onClick={() => acknowledgeAnnouncement(true)}>{t('reviewSummary')}</button>
                <button className="text-button" type="button" onClick={() => acknowledgeAnnouncement(false)}>{t('understood')}</button>
              </div>
            </section>
          )}

          <section className="children-section content-width">
            <div className="section-heading">
              <div><p className="eyebrow">{t('totalChildren')}: {state.children.length}</p><h2>{t('children')}</h2></div>
              <button className="button button-outline" onClick={() => setEditingChild(null)}><Plus size={18} />{t('addChild')}</button>
            </div>
            {state.children.length ? (
              <div className="children-grid">
                {state.children.map((child, index) => {
                  const activities = getActiveSelections(child, activitiesById);
                  const pricing = calculateChildPricing(activities);
                  return (
                    <article className="child-card" key={child.id}>
                      <div className="child-card-top"><span className="child-number">{String(index + 1).padStart(2, '0')}</span><div className="child-menu"><button onClick={() => setEditingChild(child)} aria-label={t('edit')}><Pencil size={17} /></button><button onClick={() => removeChild(child)} aria-label={t('remove')}><Trash2 size={17} /></button></div></div>
                      <h3>{child.nickname || t('unnamedChild')}</h3>
                      <p>{child.campus === 'chaofah' ? 'Chaofah City' : 'Cherngtalay'} · {formatGrade(child.grade)}</p>
                      <div className="child-stats"><span><strong>{activities.length}</strong>{t('activities')}</span><span><strong>{formatThb(pricing.total, locale)}</strong>{t('perTerm')}</span></div>
                      <button className="card-link" onClick={() => openPlanner(child.id)}>{t('openPlanner')}<ChevronRight size={18} /></button>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="empty-state"><UsersRound size={36} /><h3>{t('addChild')}</h3><p>{t('privacyBody')}</p><button className="button button-primary" onClick={() => setEditingChild(null)}><Plus size={18} />{t('addChild')}</button></div>
            )}
          </section>

          <div className="reset-row content-width no-print"><button className="text-button" onClick={resetAll}>{t('reset')}</button></div>

          <section className="privacy-section content-width">
            <div><LockKeyhole size={25} /><h3>{t('privacyTitle')}</h3><p>{t('privacyBody')}</p></div>
            <div><CircleDollarSign size={25} /><h3>{t('perTerm')}</h3><p>{t('invoiceNote')}</p></div>
            <div><CheckCircle2 size={25} /><h3>{t('selectionSaved')}</h3><p>{t('bookingOnly')}</p></div>
          </section>
        </main>
      )}

      {view === 'planner' && activeChild && (
        <main className="planner-page">
          <div className="planner-toolbar content-width no-print">
            <button className="back-button" onClick={() => setView('children')}><ArrowLeft size={18} />{t('back')}</button>
            <div className="child-switcher">
              {state.children.map((child) => <button key={child.id} className={child.id === activeChild.id ? 'active' : ''} onClick={() => openPlanner(child.id)}>{child.nickname || t('unnamedChild')}</button>)}
            </div>
            <button className="mobile-filter-button" onClick={() => setFiltersOpen(!filtersOpen)}><Filter size={18} />{t('filters')}</button>
          </div>

          <div className="planner-layout content-width">
            <aside className={`filter-panel no-print ${filtersOpen ? 'is-open' : ''}`}>
              <div className="filter-heading"><h2>{t('filters')}</h2><button onClick={() => { setSearch(''); setCategory('all'); setTime('all'); setDay('all'); }}>{t('clearFilters')}</button></div>
              <label className="search-field"><Search size={18} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t('searchPlaceholder')} /></label>
              <FilterGroup title={t('categories')} value={category} options={['all', 'headstart', 'paid', 'external', 'academy']} label={t} onChange={(value) => setCategory(value as CategoryFilter)} />
              <FilterGroup title={t('time')} value={time} options={['all', 'early', 'standard', 'extended', 'weekend']} label={t} onChange={(value) => setTime(value as TimeFilter)} />
              <div className="allowance-note"><strong>2 × ECA</strong><p>{t('quotaExplanation')}</p></div>
            </aside>

            <section className="catalog-panel">
              <div className="catalog-heading">
                <div><p className="eyebrow">{activeChild.campus === 'chaofah' ? 'Chaofah City' : 'Cherngtalay'} · {formatGrade(activeChild.grade)}</p><h1>{activeChild.nickname || t('unnamedChild')}</h1></div>
                <div className="selected-count"><strong>{selectedActivities.length}</strong><span>{t('selected')}</span></div>
              </div>
              <SelectionReview
                locale={locale}
                issues={activeReviewIssues}
                onRemove={(activityId) => removeSelection(activeChild.id, activityId)}
                onFindReplacement={(replacementDay) => findReplacement(activeChild.id, replacementDay)}
                onMarkReviewed={markChangesReviewed}
              />
              <div className="day-tabs no-print" role="tablist" aria-label={t('time')}>
                {(['all', ...weekdays] as const).map((item) => <button role="tab" aria-selected={day === item} className={day === item ? 'active' : ''} key={item} onClick={() => setDay(item)}>{t(item)}</button>)}
              </div>
              {eligibleActivities.length ? daysToRender.map((renderDay) => {
                const activities = sortActivitiesForDay(eligibleActivities.filter((activity) => activityOccursOn(activity, renderDay)), renderDay);
                if (!activities.length) return null;
                return (
                  <section className="day-section" key={renderDay}>
                    <div className="day-heading"><h2>{t(renderDay)}</h2><span>{activities.length} {t('activities')}</span></div>
                    <div className="activity-grid">
                      {activities.map((activity) => {
                        const selected = activeChild.selectedActivityIds.includes(activity.key);
                        const conflicted = !selected && getConflicts(activity, selectedActivities).length > 0;
                        const quotaCount = selectedActivities.filter((item) => item.quotaBased).length;
                        const quotaIndex = selectedActivities.filter((item) => item.quotaBased).findIndex((item) => item.key === activity.key);
                        const price = activity.quotaBased ? (selected ? quotaIndex >= 2 ? 5_000 : 0 : quotaCount >= 2 ? 5_000 : 0) : activity.feeThb;
                        return <ActivityCard key={`${renderDay}:${activity.key}`} activity={activity} locale={locale} selected={selected} conflicted={conflicted} price={price} onToggle={() => toggleActivity(activity)} />;
                      })}
                    </div>
                  </section>
                );
              }) : <div className="empty-state compact"><Menu size={30} /><h3>{t('noActivities')}</h3><button className="text-button" onClick={() => { setSearch(''); setCategory('all'); setTime('all'); setDay('all'); }}>{t('clearFilters')}</button></div>}
            </section>
          </div>

          <div className="mobile-total no-print">
            <div><span>{selectedActivities.length} {t('selected')}</span><strong>{formatThb(activePricing.total, locale)}</strong></div>
            <button onClick={() => setView('summary')}>{t('summary')}<ChevronRight size={18} /></button>
          </div>
        </main>
      )}

      {view === 'summary' && (
        <main className="summary-page content-width">
          <div className="summary-actions no-print">
            <button className="back-button" onClick={() => setView('children')}><ArrowLeft size={18} />{t('back')}</button>
            <div>
              <button className="button button-outline" onClick={() => window.print()}><Printer size={17} />{t('print')}</button>
              <button className="button button-outline" onClick={downloadPng}><Download size={17} />{t('download')}</button>
              <button className="button button-primary" onClick={sharePlan}><Share2 size={17} />{t('share')}</button>
            </div>
          </div>
          <div className="summary-export" ref={summaryRef}>
            <Summary
              locale={locale}
              children={state.children}
              activitiesById={activitiesById}
              onPlan={openPlanner}
              reviewIssuesByChild={reviewIssuesByChild}
              onRemoveSelection={removeSelection}
              onFindReplacement={findReplacement}
              onMarkReviewed={markChangesReviewed}
            />
            <div className="png-export-credit" aria-hidden="true">
              <span>HeadStart ECA Planner</span>
              <strong>headstartphuket.com/eca-planner</strong>
            </div>
          </div>
          <div className="share-links no-print">
            <span>{t('share')}:</span>
            <a href={`https://t.me/share/url?url=${encodeURIComponent(APP_URL)}`} target="_blank" rel="noreferrer">Telegram</a>
            <a href={`https://wa.me/?text=${encodeURIComponent(APP_URL)}`} target="_blank" rel="noreferrer">WhatsApp</a>
            <a href={`https://social-plugins.line.me/lineit/share?url=${encodeURIComponent(APP_URL)}`} target="_blank" rel="noreferrer">LINE</a>
          </div>
        </main>
      )}

      {editingChild !== undefined && <ChildEditor locale={locale} child={editingChild} onSave={saveChild} onClose={() => setEditingChild(undefined)} />}
      {conflict && (
        <div className="modal-backdrop" role="presentation">
          <section className="modal conflict-modal" role="dialog" aria-modal="true" aria-labelledby="conflict-title">
            <p className="eyebrow">{t('planner')}</p><h2 id="conflict-title">{t('conflictTitle')}</h2><p>{t('conflictBody')}</p>
            <div className="conflict-pair"><strong>{conflict.target.title}</strong><span>↕</span>{conflict.conflicts.map((item) => <strong key={item.key}>{item.title}</strong>)}</div>
            <div className="modal-actions"><button className="button button-quiet" onClick={() => setConflict(null)}>{t('keepCurrent')}</button><button className="button button-primary" onClick={replaceConflicts}>{t('replace')}</button></div>
          </section>
        </div>
      )}
      {notice && <div className="toast" role="status"><CheckCircle2 size={18} />{notice}</div>}
    </div>
  );
}

interface FilterGroupProps {
  title: string;
  value: string;
  options: readonly string[];
  label: (key: TranslationKey) => string;
  onChange: (value: string) => void;
}

function FilterGroup({ title, value, options, label, onChange }: FilterGroupProps) {
  return (
    <fieldset className="filter-group"><legend>{title}</legend>{options.map((option) => (
      <label key={option}><input type="radio" name={title} value={option} checked={value === option} onChange={() => onChange(option)} /><span>{label(option as TranslationKey)}</span></label>
    ))}</fieldset>
  );
}

function formatTemplate(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (placeholder, key) => key in values ? String(values[key]) : placeholder);
}
