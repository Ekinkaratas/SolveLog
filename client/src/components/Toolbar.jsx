import { useRef } from 'react';
import { LANGS, useI18n } from '../i18n.js';

export default function Toolbar({ onImport, onError, onOpenSettings, onChangeLang }) {
  const { lang, t } = useI18n();
  const fileRef = useRef(null);

  async function handleFile(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      await onImport(data);
    } catch (err) {
      onError(t('toolbar.fileError', { message: err.message }));
    }
  }

  return (
    <div className="toolbar">
      <div className="lang-switch" role="group" aria-label={t('toolbar.lang')}>
        {LANGS.map(l => (
          <button key={l} type="button" className={`lang-switch-btn${lang === l ? ' active' : ''}`} aria-pressed={lang === l} onClick={() => onChangeLang(l)}>
            {l.toUpperCase()}
          </button>
        ))}
      </div>
      <button type="button" className="btn btn-ghost" onClick={onOpenSettings}>
        {t('toolbar.settings')}
      </button>
      <a className="btn" href="/api/export" download>
        {t('toolbar.export')}
      </a>
      <button type="button" className="btn" onClick={() => fileRef.current?.click()}>
        {t('toolbar.import')}
      </button>
      <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={handleFile} />
    </div>
  );
}
