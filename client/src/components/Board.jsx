import { useMemo, useRef, useState } from 'react';
import { DndContext, DragOverlay, KeyboardSensor, MouseSensor, TouchSensor, closestCorners, useSensor, useSensors } from '@dnd-kit/core';
import { arrayMove, sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import { COLUMNS, COLUMN_IDS, groupColumns } from '../columns.js';
import Column from './Column.jsx';
import { CardBody } from './ProblemCard.jsx';

function findContainer(cols, id) {
  if (COLUMN_IDS.includes(id)) return id;
  return COLUMN_IDS.find(c => cols[c].includes(id));
}

export default function Board({ problems, workspace, platform, onMove, onDelete, onEditMinutes, onSolve, onShowCode, onCloseWorkspace }) {
  const byId = useMemo(() => new Map(problems.map(p => [p.id, p])), [problems]);
  const serverColumns = useMemo(() => groupColumns(problems), [problems]);
  const [dragColumns, setDragColumns] = useState(null);
  const [activeId, setActiveId] = useState(null);
  const [busy, setBusy] = useState(false);
  const colsRef = useRef(null);
  const originRef = useRef(null);

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const columns = dragColumns || serverColumns;

  function setCols(next) {
    colsRef.current = next;
    setDragColumns(next);
  }

  function handleDragStart({ active }) {
    originRef.current = findContainer(serverColumns, active.id);
    setActiveId(active.id);
    setCols(Object.fromEntries(COLUMN_IDS.map(c => [c, [...serverColumns[c]]])));
  }

  function handleDragOver({ active, over }) {
    const prev = colsRef.current;
    if (!over || !prev) return;
    const from = findContainer(prev, active.id);
    const to = findContainer(prev, over.id);
    if (!from || !to || from === to) return;
    const toItems = [...prev[to]];
    let index = toItems.indexOf(over.id);
    if (index < 0) {
      index = toItems.length;
    } else {
      const translated = active.rect.current.translated;
      if (translated && translated.top > over.rect.top + over.rect.height / 2) index += 1;
    }
    toItems.splice(index, 0, active.id);
    setCols({ ...prev, [from]: prev[from].filter(x => x !== active.id), [to]: toItems });
  }

  async function handleDragEnd({ active, over }) {
    setActiveId(null);
    let cols = colsRef.current;
    const origin = originRef.current;
    if (!over || !cols || !origin) {
      setCols(null);
      return;
    }
    const to = findContainer(cols, active.id);
    const overContainer = findContainer(cols, over.id);
    if (to === overContainer && !COLUMN_IDS.includes(over.id)) {
      const oldIndex = cols[to].indexOf(active.id);
      const newIndex = cols[to].indexOf(over.id);
      if (oldIndex !== newIndex) {
        cols = { ...cols, [to]: arrayMove(cols[to], oldIndex, newIndex) };
        setCols(cols);
      }
    }
    const index = cols[to].indexOf(active.id);
    if (to === origin && index === serverColumns[origin].indexOf(active.id)) {
      setCols(null);
      return;
    }
    setBusy(true);
    try {
      await onMove({ id: active.id, from: origin, to, index });
    } finally {
      setCols(null);
      setBusy(false);
    }
  }

  function handleDragCancel() {
    setActiveId(null);
    setCols(null);
  }

  const activeProblem = activeId != null ? byId.get(activeId) : null;

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
      onDragCancel={handleDragCancel}
    >
      <div className="board">
        {COLUMNS.map(col => (
          <Column
            key={col.id}
            column={col}
            items={columns[col.id].map(id => byId.get(id)).filter(Boolean)}
            disabled={busy}
            workspace={workspace}
            platform={platform}
            onDelete={onDelete}
            onEditMinutes={onEditMinutes}
            onSolve={onSolve}
            onShowCode={onShowCode}
            onCloseWorkspace={onCloseWorkspace}
          />
        ))}
      </div>
      <DragOverlay>{activeProblem ? <CardBody problem={activeProblem} overlay /> : null}</DragOverlay>
    </DndContext>
  );
}
