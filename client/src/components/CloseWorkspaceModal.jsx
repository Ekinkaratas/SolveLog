import { useEffect, useState } from 'react';
import { useI18n } from '../i18n.js';

export default function CloseWorkspaceModal({ problemTitle, workspace, settings, onConfirm, onCancel }) {
  const { t } = useI18n();
  const [dontShow, setDontShow] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    function onKey(e) {
      if (e.key === 'Escape') onCancel();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onCancel]);

  async function confirm() {
    setBusy(true);
    await onConfirm(dontShow);
    setBusy(false);
  }

  return (
    <div className="modal-backdrop" onMouseDown={e => e.target === e.currentTarget && onCancel()}>
      <div className="modal modal-wide" role="alertdialog" aria-modal="true" aria-labelledby="close-title" aria-describedby="close-desc">
        <h3 id="close-title">{t('close.title')}</h3>
        <p className="muted modal-sub">
          {problemTitle} · {workspace.langLabel}
        </p>
        <div id="close-desc" className="callout callout-warn">
          <strong>{t('close.warnStrong')}</strong>
          <br />
          {t('close.warnBody', { file: workspace.file })}
        </div>
        {settings.autoCloseVsCode ? (
          <div className="callout">
            <strong>{t('close.autoStrong')}</strong> {t('close.autoRest')} {t(settings.autoSave ? 'close.autoSaveOn' : 'close.autoSaveOff')}
          </div>
        ) : settings.platform === 'win32' ? (
          <div className="callout callout-error">
            <strong>{t('close.manualWinStrong')}</strong> {t('close.manualWin')}
          </div>
        ) : (
          <div className="callout">{t('close.manualOther')}</div>
        )}
        <label className="check">
          <input type="checkbox" checked={dontShow} onChange={e => setDontShow(e.target.checked)} />
          <span>{t('close.dontShow')}</span>
        </label>
        <div className="modal-actions">
          <button type="button" className="btn" onClick={onCancel}>
            {t('common.cancel')}
          </button>
          <button type="button" className="btn btn-danger" onClick={confirm} disabled={busy}>
            {busy ? t('close.closing') : t('close.confirm')}
          </button>
        </div>
      </div>
    </div>
  );
}
