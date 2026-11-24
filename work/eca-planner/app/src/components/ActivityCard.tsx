import { AlertTriangle, Check, Clock3, MapPin, Plus, Users } from 'lucide-react';
import { translate, type TranslationKey } from '../i18n';
import { numberLocales } from '../i18n';
import type { Activity, Locale } from '../types';

interface ActivityCardProps {
  activity: Activity;
  locale: Locale;
  selected: boolean;
  conflicted: boolean;
  price: number;
  onToggle: () => void;
}

export function ActivityCard({ activity, locale, selected, conflicted, price, onToggle }: ActivityCardProps) {
  const t = (key: TranslationKey) => translate(locale, key);
  const sessions = activity.sessions.map((session) => `${t(session.day)} ${session.start}–${session.end}`).join(' · ');
  const capacity = activity.capacityMax
    ? activity.capacityMin && activity.capacityMin !== activity.capacityMax
      ? `${activity.capacityMin}–${activity.capacityMax}`
      : `${activity.capacityMax}`
    : t('tbc');

  return (
    <article className={`activity-card ${selected ? 'is-selected' : ''} ${conflicted ? 'is-conflicting' : ''} ${!activity.selectable ? 'is-disabled' : ''}`}>
      <div className="activity-topline">
        <div className="activity-tags">
          <span className={`kind-tag kind-${activity.kind}`}>{kindLabel(activity, t)}</span>
          {activity.offCampus && <span className="outline-tag">{t('offCampus')}</span>}
          {activity.invitationOnly && <span className="outline-tag">{t('inviteOnly')}</span>}
          {conflicted && <span className="conflict-tag"><AlertTriangle size={12} />{t('conflictTitle')}</span>}
        </div>
        <strong className={`activity-price ${price === 0 ? 'is-free' : ''}`}>
          {price === 0 ? t('included') : formatThb(price, locale)}
        </strong>
      </div>
      <h3>{activity.title}</h3>
      <div className="activity-meta">
        <span><Clock3 size={16} />{sessions || t('unavailable')}</span>
        <span><MapPin size={16} />{activity.location || t('tbc')}</span>
        <span><Users size={16} />{capacity}</span>
      </div>
      {activity.teacher && <p className="activity-teacher">{activity.teacher}</p>}
      {activity.dataNote && <p className="data-note">{activity.dataNote}</p>}
      <button
        className={`select-activity ${selected ? 'selected' : ''}`}
        type="button"
        disabled={!activity.selectable}
        onClick={onToggle}
        aria-pressed={selected}
      >
        {selected ? <Check size={18} /> : <Plus size={18} />}
        {selected ? t('selected') : activity.selectable ? t('openPlanner') : t('unavailable')}
      </button>
    </article>
  );
}

function kindLabel(activity: Activity, t: (key: TranslationKey) => string) {
  if (activity.kind === 'headstart' || activity.kind === 'booster') return t('headstart');
  if (activity.kind === 'academy') return t('academy');
  if (activity.kind === 'external') return t('external');
  if (activity.kind === 'eal' || activity.kind === 'aen' || activity.kind === 'vapp') return activity.kind.toUpperCase();
  return t('paid');
}

export function formatThb(value: number, locale: Locale): string {
  return new Intl.NumberFormat(numberLocales[locale], {
    style: 'currency',
    currency: 'THB',
    currencyDisplay: 'code',
    maximumFractionDigits: 0,
  }).format(value);
}
