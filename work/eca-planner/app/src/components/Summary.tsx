import { CalendarDays, MapPin } from 'lucide-react';
import { translate, type TranslationKey } from '../i18n';
import { getActiveSelections, type ReviewIssue } from '../lib/catalog-review';
import { calculateChildPricing, formatGrade } from '../lib/planner';
import type { Activity, ChildProfile, Locale, Weekday } from '../types';
import { formatThb } from './ActivityCard';
import { SelectionReview } from './SelectionReview';

interface SummaryProps {
  locale: Locale;
  children: ChildProfile[];
  activitiesById: Map<string, Activity>;
  onPlan: (childId: string) => void;
  reviewIssuesByChild: Map<string, ReviewIssue[]>;
  onRemoveSelection: (childId: string, activityId: string) => void;
  onFindReplacement: (childId: string, day: Weekday | null) => void;
  onMarkReviewed: () => void;
}

export function Summary({
  locale, children, activitiesById, onPlan, reviewIssuesByChild, onRemoveSelection, onFindReplacement, onMarkReviewed,
}: SummaryProps) {
  const t = (key: TranslationKey) => translate(locale, key);
  const total = children.reduce((sum, child) => {
    const selected = getActiveSelections(child, activitiesById);
    return sum + calculateChildPricing(selected).total;
  }, 0);

  return (
    <section className="summary-sheet" aria-labelledby="summary-title">
      <div className="section-heading summary-heading">
        <div>
          <p className="eyebrow">HeadStart · Term 1</p>
          <h2 id="summary-title">{t('summary')}</h2>
        </div>
        <div className="family-total"><span>{t('total')}</span><strong>{formatThb(total, locale)}</strong></div>
      </div>

      <div className="summary-children">
        {children.map((child, index) => {
          const selected = getActiveSelections(child, activitiesById);
          const pricing = calculateChildPricing(selected);
          const reviewIssues = reviewIssuesByChild.get(child.id) ?? [];
          return (
            <article className="summary-child" key={child.id}>
              <div className="summary-child-heading">
              <div className="child-index">{index + 1}</div>
                <div><h3>{child.nickname || t('unnamedChild')}</h3><p>{child.campus === 'chaofah' ? 'Chaofah City' : 'Cherngtalay'} · {formatGrade(child.grade)}</p></div>
                <strong>{formatThb(pricing.total, locale)}</strong>
              </div>
              <SelectionReview
                locale={locale}
                issues={reviewIssues}
                onRemove={(activityId) => onRemoveSelection(child.id, activityId)}
                onFindReplacement={(day) => onFindReplacement(child.id, day)}
                onMarkReviewed={onMarkReviewed}
              />
              {selected.length ? (
                <div className="summary-activity-list">
                  {selected.map((activity) => (
                    <div className="summary-activity" key={activity.key}>
                      <div><strong>{activity.title}</strong><span><CalendarDays size={14} />{activity.sessions.map((session) => `${t(session.day)} ${session.start}–${session.end}`).join(' · ')}</span></div>
                      <span><MapPin size={14} />{activity.location || t('tbc')}</span>
                    </div>
                  ))}
                </div>
              ) : <p className="empty-inline">{t('noSelection')}</p>}
              <div className="price-breakdown">
                <span>{pricing.freeCount} {t('freeAllowance')}</span>
                {pricing.extraCount > 0 && <span>{t('extra')}: {formatThb(pricing.extraCost, locale)}</span>}
                {pricing.paidCost > 0 && <span>{t('paidActivities')}: {formatThb(pricing.paidCost, locale)}</span>}
                <button className="text-button no-print" type="button" onClick={() => onPlan(child.id)}>{t('openPlanner')}</button>
              </div>
            </article>
          );
        })}
      </div>
      <p className="summary-disclaimer">{t('bookingOnly')}</p>
    </section>
  );
}
