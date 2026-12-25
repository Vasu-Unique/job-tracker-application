import { DndContext, DragOverlay, KeyboardSensor, MouseSensor, TouchSensor, pointerWithin, rectIntersection, useDraggable, useDroppable, useSensor, useSensors } from '@dnd-kit/core';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Avatar } from '@/components/common/Avatar';
import { DueDate } from '@/components/common/DueDate';
import { RowMenu } from '@/components/ui/Menu';
import { Count } from '@/components/ui/Tabs';
import { CLOSED, PIPELINE, STATUS } from '@/data/constants';
import { changeStatus } from '@/features/recordActions';
import { cn } from '@/utils/cn';
import { StatusItems } from './StatusMenu';

const DOTS = { neutral: 'bg-ink-muted', blue: 'bg-blue', indigo: 'bg-primary', amber: 'bg-amber', teal: 'bg-teal', green: 'bg-green', red: 'bg-red' };

// Prefer the column under the pointer; keyboard dragging has no pointer, so fall back to overlap.
const detectColumn = (args) => {
  const hits = pointerWithin(args);
  return hits.length ? hits : rectIntersection(args);
};

function CardBody({ row }) {
  return (
    <>
      <div className="flex items-center gap-2.5 pr-8">
        <Avatar name={row.companyName} size="sm" />
        <span className="truncate text-label text-ink-soft">{row.companyName}</span>
      </div>
      <Link to={`/applications/${row.id}`} draggable={false} className="mt-2.5 block font-semibold underline-offset-4 hover:underline">{row.title}</Link>
      <p className="mt-1 text-label text-ink-muted">{[row.city, row.workMode].filter(Boolean).join(', ') || 'Location not added'}</p>
      {row.followUp && <p className="mt-3 border-t border-line pt-2.5 text-label text-ink-muted">Follow up: <DueDate date={row.followUp.dueDate} /></p>}
    </>
  );
}

function KanbanCard({ row }) {
  const { setNodeRef, listeners, attributes, isDragging } = useDraggable({ id: row.id, attributes: { role: 'group' } });
  return (
    <li className="relative">
      <div
        ref={setNodeRef}
        {...listeners}
        {...attributes}
        aria-label={`${row.title} at ${row.companyName}`}
        className={cn('cursor-grab touch-manipulation rounded-control border border-line bg-surface p-3.5 shadow-control transition-shadow hover:shadow-lift', isDragging && 'opacity-40')}
      >
        <CardBody row={row} />
      </div>
      <div className="absolute top-2.5 right-2.5">
        <RowMenu label={`Move ${row.title} at ${row.companyName}`}><StatusItems application={row} /></RowMenu>
      </div>
    </li>
  );
}

function DropZone({ status, rows, compact }) {
  const { setNodeRef, isOver } = useDroppable({ id: status.value });
  return (
    <div
      ref={setNodeRef}
      className={cn('rounded-card bg-subtle p-2.5 outline-primary/40 transition-colors', !compact && 'flex-1', isOver && 'bg-primary-soft outline-2')}
    >
      <h3 className="mb-2.5 flex items-center gap-2 px-1.5 pt-1 text-label font-semibold">
        <span aria-hidden className={cn('size-2 rounded-full', DOTS[status.tone])} />
        {status.label}
        <Count className="ml-auto bg-line/70">{rows.length}</Count>
      </h3>
      <ul className="space-y-2.5">{rows.map((row) => <KanbanCard key={row.id} row={row} />)}</ul>
      {!rows.length && <p className={cn('rounded-control border border-dashed border-line-strong px-3 text-center text-label text-ink-muted', compact ? 'py-3' : 'py-8')}>Drop here</p>}
    </div>
  );
}

export function KanbanBoard({ rows }) {
  const [activeId, setActiveId] = useState(null);
  const active = rows.find((r) => r.id === activeId);
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    // A short press starts a drag on touch, so swiping still scrolls the board.
    useSensor(TouchSensor, { activationConstraint: { delay: 220, tolerance: 8 } }),
    useSensor(KeyboardSensor),
  );
  const inStatus = (status) => rows.filter((r) => r.status === status);
  const nameOf = (id) => {
    const row = rows.find((r) => r.id === id);
    return row ? `${row.title} at ${row.companyName}` : '';
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={detectColumn}
      onDragStart={({ active: a }) => setActiveId(a.id)}
      onDragCancel={() => setActiveId(null)}
      onDragEnd={({ active: a, over }) => {
        setActiveId(null);
        if (over) changeStatus(a.id, over.id);
      }}
      accessibility={{
        screenReaderInstructions: { draggable: 'Press space to pick up, arrow keys to move, space to drop and escape to cancel. The Move menu on each card does the same.' },
        announcements: {
          onDragStart: ({ active: a }) => `Picked up ${nameOf(a.id)}.`,
          onDragOver: ({ over }) => (over ? `Over ${STATUS[over.id].label}.` : 'Not over a status.'),
          onDragEnd: ({ active: a, over }) => (over ? `${nameOf(a.id)} moved to ${STATUS[over.id].label}.` : 'Dropped. Nothing changed.'),
          onDragCancel: () => 'Move cancelled.',
        },
      }}
    >
      <div tabIndex={0} role="group" aria-label="Applications by status" className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-4 sm:-mx-8 sm:px-8">
        {PIPELINE.map((status) => (
          <div key={status.value} className="flex w-64 shrink-0 flex-col"><DropZone status={status} rows={inStatus(status.value)} /></div>
        ))}
        <div className="flex w-64 shrink-0 flex-col gap-3">
          {CLOSED.map((status) => <DropZone key={status.value} status={status} rows={inStatus(status.value)} compact />)}
        </div>
      </div>
      <DragOverlay dropAnimation={null}>
        {active && <div className="w-59 rotate-2 cursor-grabbing rounded-control border border-line bg-surface p-3.5 shadow-menu"><CardBody row={active} /></div>}
      </DragOverlay>
    </DndContext>
  );
}
