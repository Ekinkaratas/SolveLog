import { useEffect, useRef, useState } from 'react';
import { formatDuration } from '../formatDuration.js';
import { useI18n } from '../i18n.js';

export default function DurationModal({ title, problemTitle, initial, fromTimer = false, onConfirm, onCancel }) {
  const { lang, t } = useI18n();
  const [value, setValue] = useState(initial === null || initial === undefined ? '' : String(initial));
  const [touched, setTouched] = useState(false);
  const inputRef = useRef(null);
  const valid = /^\d+$/.test(value.trim()) && Number(value) > 0;

  useEffect(() => {
    inputRef.current?.focus();
    inputRef.current?.select();
  }, []);

  useEffect(() => {
    function onKey(e) {
      if (e.key === 'Escape') onCancel();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onCancel]);

  function handleSubmit(e) {
    e.preventDefault();
    setTouched(true);
    if (valid) onConfirm(Number(value));
  }

  return (
    <div className="modal-backdrop" onMouseDown={e => e.target === e.currentTarget && onCancel()}>
      <form className="modal" role="dialog" aria-modal="true" aria-labelledby="duration-title" noValidate onSubmit={handleSubmit}>
        <h3 id="duration-title">{title}</h3>
        {problemTitle && <p className="muted modal-sub">{problemTitle}</p>}
        {fromTimer && <p className="callout">{t('duration.timer')}</p>}
        <label className="field">
          <span>{t('duration.label')}</span>
          <input
            ref={inputRef}
            type="number"
            inputMode="numeric"
            min="1"
            step="1"
            value={value}
            onChange={e => setValue(e.target.value)}
            aria-invalid={touched && !valid}
          />
        </label>
        <p className={`hint${touched && !valid ? ' hint-error' : ''}`}>
          {valid ? `= ${formatDuration(Number(value), lang)}` : touched ? t('duration.invalid') : ' '}
        </p>
        <div className="modal-actions">
          <button type="button" className="btn" onClick={onCancel}>
            {t('common.cancel')}
          </button>
          <button type="submit" className="btn btn-primary" disabled={touched && !valid}>
            {t('common.save')}
          </button>
        </div>
      </form>
    </div>
  );
}
