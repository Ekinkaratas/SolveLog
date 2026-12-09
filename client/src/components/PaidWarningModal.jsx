import { useEffect, useRef, useState } from 'react';
import { useI18n } from '../i18n.js';

export default function PaidWarningModal({ problem, body, confirmLabel, onConfirm, onCancel }) {
  const { t } = useI18n();
  const cancelRef = useRef(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    cancelRef.current?.focus();
    function onKey(e) {
      if (e.key === 'Escape') onCancel();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onCancel]);

  async function confirm() {
    setBusy(true);
    await onConfirm();
    setBusy(false);
  }

  return (
    <div className="modal-backdrop" onMouseDown={e => e.target === e.currentTarget && onCancel()}>
      <div className="modal modal-wide" role="alertdialog" aria-modal="true" aria-labelledby="paid-title" aria-describedby="paid-desc">
        <h3 id="paid-title">🔒 {t('paid.title')}</h3>
        <p className="muted modal-sub">
          {problem.number != null ? `#${problem.number} ` : ''}
          {problem.title}
        </p>
        <p id="paid-desc" className="callout callout-warn">
          {body}
        </p>
        <div className="modal-actions">
          <button ref={cancelRef} type="button" className="btn" onClick={onCancel}>
            {t('common.cancel')}
          </button>
          <button type="button" className="btn btn-primary" onClick={confirm} disabled={busy}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
