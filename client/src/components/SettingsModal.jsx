import { useEffect } from 'react';
import { LANGS, useI18n } from '../i18n.js';
import WorkspacePrefs from './WorkspacePrefs.jsx';

const LANG_NAMES = { tr: 'Türkçe', en: 'English' };

export default function SettingsModal({ settings, onChange, onClose }) {
  const { lang, t } = useI18n();

  useEffect(() => {
    function onKey(e) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="modal-backdrop" onMouseDown={e => e.target === e.currentTarget && onClose()}>
      <div className="modal modal-wide" role="dialog" aria-modal="true" aria-labelledby="settings-title">
        <h3 id="settings-title">{t('settings.title')}</h3>
        <p className="muted modal-sub">{t('settings.sub')}</p>

        <h4 className="settings-section">{t('settings.language')}</h4>
        <div className="settings-grid">
          <label className="field">
            <span>{t('settings.uiLang')}</span>
            <select value={lang} onChange={e => onChange({ uiLang: e.target.value })}>
              {LANGS.map(l => (
                <option key={l} value={l}>
                  {LANG_NAMES[l]}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>{t('settings.fileLang')}</span>
            <select value={settings.fileLang || lang} onChange={e => onChange({ fileLang: e.target.value })}>
              {LANGS.map(l => (
                <option key={l} value={l}>
                  {LANG_NAMES[l]}
                </option>
              ))}
            </select>
          </label>
        </div>
        <p className="hint">{t('settings.fileLangDesc')}</p>

        <h4 className="settings-section">{t('settings.environment')}</h4>
        <WorkspacePrefs settings={settings} onChange={onChange} showConfirm />
        <ul className="info-list">
          <li>{t('settings.extensions')}</li>
        </ul>
        <div className="modal-actions">
          <button type="button" className="btn btn-primary" onClick={onClose}>
            {t('common.close')}
          </button>
        </div>
      </div>
    </div>
  );
}
