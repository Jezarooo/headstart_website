import { AlertTriangle, Search, Trash2 } from 'lucide-react';
import { translate } from '../i18n';
import type { Locale, Weekday } from '../types';
import type { ReviewIssue } from '../lib/catalog-review';

interface SelectionReviewProps {
  locale: Locale;
  issues: ReviewIssue[];
  onRemove: (activityId: string) => void;
  onFindReplacement: (day: Weekday | null) => void;
  onMarkReviewed?: () => void;
}

export function SelectionReview({ locale, issues, onRemove, onFindReplacement, onMarkReviewed }: SelectionReviewProps) {
  if (!issues.length) return null;
  const t = (key: Parameters<typeof translate>[1]) => translate(locale, key);
  const hasCatalogChanges = issues.some((issue) => issue.type === 'changed' || issue.type === 'restored');

  return (
    <section className="selection-review" aria-label={t('needsReview')}>
      <div className="selection-review-heading">
        <AlertTriangle size={20} />
        <div><h3>{t('needsReview')}</h3><p>{t('reviewChangesBody')}</p></div>
      </div>
      <div className="selection-review-list">
        {issues.map((issue) => (
          <article className="selection-review-item" key={issue.id}>
            <div>
              <strong>{issue.title || t('unknownActivity')}</strong>
              <span>{t(issue.reason)}</span>
              {issue.details.length > 0 && <small>{issue.details.map((detail) => t(detail)).join(' · ')}</small>}
            </div>
            {issue.removable && issue.activityId && (
              <div className="selection-review-actions no-print">
                <button type="button" className="text-button" onClick={() => onFindReplacement(issue.day)}><Search size={15} />{t('findReplacement')}</button>
                <button type="button" className="text-button danger" onClick={() => onRemove(issue.activityId!)}><Trash2 size={15} />{t('removeFromPlan')}</button>
              </div>
            )}
          </article>
        ))}
      </div>
      {hasCatalogChanges && onMarkReviewed && <button className="secondary-action no-print" type="button" onClick={onMarkReviewed}>{t('markReviewed')}</button>}
    </section>
  );
}
