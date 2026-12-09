import { useEffect, useState } from 'react';
import { useI18n } from '../i18n.js';
import WorkspacePrefs from './WorkspacePrefs.jsx';

export default function LanguageModal({ problem, languages, vscode, defaultLang, settings, onChangeSetting, onConfirm, onCancel, onRefresh }) {
  const { t } = useI18n();
  const firstAvailable = languages.find(l => l.available)?.id;
  const initial = languages.find(l => l.id === defaultLang && l.available) ? defaultLang : firstAvailable;
  const [selected, setSelected] = useState(initial || null);
  const [infoId, setInfoId] = useState(null);
  const [busy, setBusy] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const current = languages.find(l => l.id === selected);
  const info = languages.find(l => l.id === infoId && !l.available);

  useEffect(() => {
    function onKey(e) {
      if (e.key === 'Escape') onCancel();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onCancel]);

  function pick(lang) {
    if (lang.available) {
      setSelected(lang.id);
      setInfoId(null);
    } else {
      setInfoId(lang.id);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!selected || busy) return;
    setBusy(true);
    await onConfirm(selected);
    setBusy(false);
  }

  async function refresh() {
    setRefreshing(true);
    await onRefresh();
    setRefreshing(false);
  }

  function status(l) {
    if (!l.available) return t('lang.notInstalled');
    return t(l.extensionMissing ? 'lang.noExtension' : 'lang.installed');
  }

  return (
    <div className="modal-backdrop" onMouseDown={e => e.target === e.currentTarget && onCancel()}>
      <form className="modal modal-wide" role="dialog" aria-modal="true" aria-labelledby="lang-title" onSubmit={handleSubmit}>
        <h3 id="lang-title">{t('lang.title')}</h3>
        <p className="muted modal-sub">{problem.title}</p>
        {!vscode && <p className="callout callout-error">{t('lang.vscodeMissing')}</p>}
        <div className="lang-grid" role="radiogroup" aria-label={t('lang.aria')}>
          {languages.map(l => (
            <button
              type="button"
              key={l.id}
              role="radio"
              aria-checked={selected === l.id}
              aria-disabled={!l.available}
              className={`lang-option${selected === l.id ? ' selected' : ''}${l.available ? '' : ' unavailable'}`}
              title={l.available ? l.version || '' : l.installHint}
              onClick={() => pick(l)}
            >
              <span className="lang-name">{l.label}</span>
              <span className="lang-status">{status(l)}</span>
            </button>
          ))}
        </div>
        {info && (
          <p className="callout callout-error">
            <strong>{t('lang.cannotSelect', { lang: info.label })}</strong> {info.installHint} {t('lang.afterInstall')}
          </p>
        )}
        {current?.extensionHint && <p className="callout callout-warn">{current.extensionHint}</p>}
        <WorkspacePrefs settings={settings} onChange={onChangeSetting} compact />
        <ul className="info-list">
          <li>{t('lang.infoSingle')}</li>
          {settings.platform === 'win32' && <li>{t('lang.infoLockedWin')}</li>}
          <li>{t('lang.infoExtensions')}</li>
        </ul>
        <div className="modal-actions">
          <button type="button" className="btn btn-ghost" onClick={refresh} disabled={refreshing}>
            {refreshing ? t('lang.checking') : t('lang.checkAgain')}
          </button>
          <span className="spacer" />
          <button type="button" className="btn" onClick={onCancel}>
            {t('common.cancel')}
          </button>
          <button type="submit" className="btn btn-primary" disabled={!selected || busy || !vscode}>
            {busy ? t('lang.opening') : t('lang.open')}
          </button>
        </div>
      </form>
    </div>
  );
}
