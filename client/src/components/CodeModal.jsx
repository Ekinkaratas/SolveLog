import { useEffect, useState } from 'react';
import { useI18n } from '../i18n.js';

export default function CodeModal({ problem, data, langLabel, onClose }) {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    function onKey(e) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(data.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="modal-backdrop" onMouseDown={e => e.target === e.currentTarget && onClose()}>
      <div className="modal modal-code" role="dialog" aria-modal="true" aria-labelledby="code-title">
        <div className="code-head">
          <h3 id="code-title">{problem.title}</h3>
          {data.code && <span className="pill">{langLabel}</span>}
          {data.live && <span className="pill pill-live">{t('code.live')}</span>}
        </div>
        {data.code ? <pre className="code-view">{data.code}</pre> : <p className="empty">{t('code.empty')}</p>}
        <div className="modal-actions">
          {data.code && (
            <button type="button" className="btn" onClick={copy}>
              {copied ? t('code.copied') : t('code.copy')}
            </button>
          )}
          <button type="button" className="btn btn-primary" onClick={onClose}>
            {t('common.close')}
          </button>
        </div>
      </div>
    </div>
  );
}
