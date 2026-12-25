import { ChevronDown, Plus } from 'lucide-react';
import { useId, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Count } from '@/components/ui/Tabs';
import { openOverlay } from '@/store/useUiStore';
import { cn } from '@/utils/cn';
import { TaskItem } from './TaskItem';

export function TaskGroup({ title, tasks, urgent, defaultOpen = true, addDate, emptyText }) {
  const [open, setOpen] = useState(defaultOpen);
  const id = useId();
  return (
    <Card>
      <h2>
        <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)} className="flex h-14 w-full items-center gap-2.5 rounded-card px-5 text-left text-section font-semibold">
          <ChevronDown aria-hidden className={cn('size-4 text-ink-muted transition-transform', !open && '-rotate-90')} />
          {title}
          <Count className={cn(urgent && tasks.length && 'bg-now-soft text-now')}>{tasks.length}</Count>
        </button>
      </h2>
      <div id={id} hidden={!open} className="px-5 pb-4">
        {tasks.length > 0
          ? <ul className="divide-y divide-line">{tasks.map((task) => <TaskItem key={task.id} task={task} />)}</ul>
          : <p className="pb-2 text-ink-muted">{emptyText}</p>}
        {addDate !== undefined && (
          <Button size="sm" variant="soft" className="mt-2" onClick={() => openOverlay('task', { defaults: { dueDate: addDate } })}><Plus />Add task</Button>
        )}
      </div>
    </Card>
  );
}
