import { useI18n } from '../i18n.js';

export default function WorkspacePrefs({ settings, onChange, compact = false, showConfirm = false }) {
  const { t } = useI18n();
  const supported = settings.autoCloseSupported;

  return (
    <div className={`prefs${compact ? ' prefs-compact' : ''}`}>
      <label className={`pref${supported ? '' : ' pref-disabled'}`}>
        <input type="checkbox" checked={Boolean(settings.autoCloseVsCode)} disabled={!supported} onChange={e => onChange({ autoCloseVsCode: e.target.checked })} />
        <span>
          <strong>{t('prefs.autoClose')}</strong>
          <small>{supported ? [t('prefs.autoCloseDesc'), settings.autoCloseNote].filter(Boolean).join(' ') : settings.autoCloseNote}</small>
        </span>
      </label>
      <label className="pref">
        <input type="checkbox" checked={Boolean(settings.autoSave)} onChange={e => onChange({ autoSave: e.target.checked })} />
        <span>
          <strong>{t('prefs.autoSave')}</strong>
          <small>{t('prefs.autoSaveDesc')}</small>
        </span>
      </label>
      {showConfirm && (
        <label className="pref">
          <input type="checkbox" checked={Boolean(settings.confirmCloseWorkspace)} onChange={e => onChange({ confirmCloseWorkspace: e.target.checked })} />
          <span>
            <strong>{t('prefs.confirm')}</strong>
            <small>{t('prefs.confirmDesc')}</small>
          </span>
        </label>
      )}
    </div>
  );
}
