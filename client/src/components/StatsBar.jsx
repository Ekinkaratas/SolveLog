import { COLUMNS, columnTitle } from '../columns.js';
import { formatDuration } from '../formatDuration.js';
import { useI18n } from '../i18n.js';

export default function StatsBar({ problems }) {
  const { lang, t } = useI18n();
  const timed = problems.filter(p => p.status !== 'backlog' && p.minutes != null);
  const avg = timed.length ? Math.round(timed.reduce((s, p) => s + p.minutes, 0) / timed.length) : null;

  return (
    <div className="stats" aria-label={t('stats.label')}>
      <div className="stat">
        <span className="stat-value">{problems.length}</span>
        <span className="stat-label">{t('stats.total')}</span>
      </div>
      {COLUMNS.map(c => (
        <div key={c.id} className={`stat stat-${c.id}`}>
          <span className="stat-value">{problems.filter(p => p.status === c.id).length}</span>
          <span className="stat-label">{columnTitle(c.id, t)}</span>
        </div>
      ))}
      <div className="stat">
        <span className="stat-value">{avg == null ? '—' : formatDuration(avg, lang)}</span>
        <span className="stat-label">{t('stats.avg')}</span>
      </div>
    </div>
  );
}
