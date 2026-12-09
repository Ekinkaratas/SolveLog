import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { formatDuration } from '../formatDuration.js';
import { columnTitle } from '../columns.js';
import { useI18n } from '../i18n.js';
import ProblemCard from './ProblemCard.jsx';

export default function Column({ column, items, disabled, workspace, ...cardProps }) {
  const { lang, t } = useI18n();
  const { setNodeRef, isOver } = useDroppable({ id: column.id });
  const total = items.reduce((sum, p) => sum + (p.minutes || 0), 0);
  const isBacklog = column.id === 'backlog';
  const title = columnTitle(column.id, t);

  return (
    <section className={`column column-${column.id}${isOver ? ' is-over' : ''}`} aria-label={title}>
      <header className="column-header">
        <h2>{title}</h2>
        <span className="column-meta">
          <span className="pill">{items.length}</span>
          {!isBacklog && <span className="pill pill-time">{formatDuration(total, lang)}</span>}
        </span>
      </header>
      <SortableContext id={column.id} items={items.map(p => p.id)} strategy={verticalListSortingStrategy}>
        <div ref={setNodeRef} className="column-body">
          {items.map(p => (
            <ProblemCard key={p.id} problem={p} disabled={disabled} workspace={workspace} {...cardProps} />
          ))}
          {items.length === 0 && <p className="empty">{t(isBacklog ? 'col.emptyBacklog' : 'col.emptyDrop')}</p>}
        </div>
      </SortableContext>
    </section>
  );
}
