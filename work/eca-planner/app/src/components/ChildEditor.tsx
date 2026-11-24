import { useEffect, useId, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import { translate, type TranslationKey } from '../i18n';
import { campuses, grades, programKinds, type ChildProfile, type Locale, type SpecialProgram } from '../types';
import { formatGrade } from '../lib/planner';

interface ChildEditorProps {
  locale: Locale;
  child: ChildProfile | null;
  onSave: (child: ChildProfile) => void;
  onClose: () => void;
}

const specialPrograms = programKinds.filter(
  (kind): kind is SpecialProgram => kind === 'booster' || kind === 'vapp' || kind === 'aen' || kind === 'eal',
);

export function ChildEditor({ locale, child, onSave, onClose }: ChildEditorProps) {
  const titleId = useId();
  const t = (key: TranslationKey) => translate(locale, key);
  const [draft, setDraft] = useState<ChildProfile>(() => child ?? makeChild());

  useEffect(() => setDraft(child ?? makeChild()), [child]);

  function submit(event: FormEvent) {
    event.preventDefault();
    onSave({ ...draft, nickname: draft.nickname.trim() });
  }

  function toggleProgram(program: SpecialProgram) {
    setDraft((current) => ({
      ...current,
      specialPrograms: current.specialPrograms.includes(program)
        ? current.specialPrograms.filter((item) => item !== program)
        : [...current.specialPrograms, program],
    }));
  }

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="modal child-editor" role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <div className="modal-heading">
          <div>
            <p className="eyebrow">{t('children')}</p>
            <h2 id={titleId}>{child ? t('edit') : t('addChild')}</h2>
          </div>
          <button className="icon-button" type="button" onClick={onClose} aria-label={t('cancel')}><X size={20} /></button>
        </div>

        <form onSubmit={submit}>
          <label className="field">
            <span>{t('childName')}</span>
            <input
              autoFocus
              maxLength={40}
              placeholder={t('nicknamePlaceholder')}
              value={draft.nickname}
              onChange={(event) => setDraft({ ...draft, nickname: event.target.value })}
            />
          </label>

          <div className="form-grid">
            <label className="field">
              <span>{t('campus')}</span>
              <select value={draft.campus} onChange={(event) => setDraft({ ...draft, campus: event.target.value as ChildProfile['campus'] })}>
                {campuses.map((campus) => <option key={campus} value={campus}>{campus === 'chaofah' ? 'Chaofah City' : 'Cherngtalay'}</option>)}
              </select>
            </label>
            <label className="field">
              <span>{t('grade')}</span>
              <select value={draft.grade} onChange={(event) => setDraft({ ...draft, grade: event.target.value as ChildProfile['grade'] })}>
                {grades.map((grade) => <option key={grade} value={grade}>{formatGrade(grade)}</option>)}
              </select>
            </label>
          </div>

          <fieldset className="program-fieldset">
            <legend>{t('specialPrograms')}</legend>
            {specialPrograms.map((program) => (
              <label className="program-option" key={program}>
                <input type="checkbox" checked={draft.specialPrograms.includes(program)} onChange={() => toggleProgram(program)} />
                <span><strong>{t(program)}</strong><small>{t(`${program}Help` as TranslationKey)}</small></span>
              </label>
            ))}
          </fieldset>

          <div className="modal-actions">
            <button className="button button-quiet" type="button" onClick={onClose}>{t('cancel')}</button>
            <button className="button button-primary" type="submit">{t('save')}</button>
          </div>
        </form>
      </section>
    </div>
  );
}

function makeChild(): ChildProfile {
  return {
    id: (globalThis.crypto?.randomUUID?.() ?? `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`),
    nickname: '',
    campus: 'chaofah',
    grade: 'year-1',
    specialPrograms: [],
    selectedActivityIds: [],
  };
}
