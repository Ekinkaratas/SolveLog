import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { formatDuration } from '../formatDuration.js';
import { useI18n } from '../i18n.js';

function stop(e) {
  e.stopPropagation();
}

const guard = { onPointerDown: stop, onMouseDown: stop, onTouchStart: stop, onKeyDown: stop };

export function CardBody({ problem, overlay = false, workspace, platform, onDelete, onEditMinutes, onSolve, onShowCode, onCloseWorkspace }) {
  const { lang, t } = useI18n();
  const diff = problem.difficulty ? problem.difficulty.toLowerCase() : null;
  const hasTime = problem.status !== 'backlog' && problem.minutes != null;
  const isActive = workspace?.problemId === problem.id;
  const blocked = Boolean(workspace) && !isActive;

  return (
    <div className={`card${overlay ? ' card-overlay' : ''}${isActive ? ' card-active' : ''}`}>
      <div className="card-top">
        {problem.lc_number != null && <span className="card-num">#{problem.lc_number}</span>}
        <span className="card-title">{problem.title}</span>
      </div>
      {isActive && (
        <div className="card-env" title={platform === 'win32' ? t('card.envTooltipWin') : undefined}>
          <span className="env-dot" aria-hidden="true" />
          <span className="env-text">{t('card.envOpen', { lang: workspace.langLabel })}</span>
          <button type="button" className="link-btn" {...guard} onClick={() => onCloseWorkspace?.()}>
            {t('card.closeEnv')}
          </button>
        </div>
      )}
      <div className="card-bottom">
        {diff && <span className={`diff diff-${diff}`}>{problem.difficulty}</span>}
        {hasTime && (
          <button type="button" className="time-btn" title={t('card.editTime')} {...guard} onClick={() => onEditMinutes?.(problem)}>
            ⏱ {formatDuration(problem.minutes, lang)}
          </button>
        )}
        <span className="card-actions">
          <button
            type="button"
            className="icon-btn"
            title={t(blocked ? 'card.blocked' : isActive ? 'card.reopen' : 'card.solve')}
            aria-label={t('card.solve')}
            aria-disabled={blocked}
            data-blocked={blocked || undefined}
            {...guard}
            onClick={() => onSolve?.(problem)}
          >
            ⌨
          </button>
          <button type="button" className="icon-btn" title={t('card.showCode')} aria-label={t('card.showCode')} {...guard} onClick={() => onShowCode?.(problem)}>
            {'{ }'}
          </button>
          {problem.url && (
            <a className="icon-btn" href={problem.url} target="_blank" rel="noreferrer" title={t('card.openLc')} aria-label={t('card.openLc')} {...guard}>
              ↗
            </a>
          )}
          <button type="button" className="icon-btn danger" title={t('card.delete')} aria-label={t('card.delete')} {...guard} onClick={() => onDelete?.(problem)}>
            🗑
          </button>
        </span>
      </div>
    </div>
  );
}

export default function ProblemCard({ problem, disabled, ...rest }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: problem.id, disabled });
  const style = { transform: CSS.Transform.toString(transform), transition };

  return (
    <div ref={setNodeRef} style={style} className={`card-wrap${isDragging ? ' is-dragging' : ''}`} {...attributes} {...listeners}>
      <CardBody problem={problem} {...rest} />
    </div>
  );
}
