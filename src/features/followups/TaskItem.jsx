import { CalendarArrowUp, Pencil, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { DueDate } from '@/components/common/DueDate';
import { Badge } from '@/components/ui/Badge';
import { Checkbox } from '@/components/ui/Checkbox';
import { MenuItem, MenuLabel, MenuSeparator, RowMenu } from '@/components/ui/Menu';
import { deleteRecord, rescheduleTask, toggleTask } from '@/features/recordActions';
import { useJobStore } from '@/store/useJobStore';
import { openOverlay } from '@/store/useUiStore';
import { cn } from '@/utils/cn';
import { shiftDays, todayKey } from '@/utils/dates';

const RESCHEDULE = [['Today', 0], ['Tomorrow', 1], ['In 3 days', 3], ['In a week', 7]];

export function TaskItem({ task, compact }) {
  const application = useJobStore((s) => s.applications.find((a) => a.id === task.applicationId));
  const company = useJobStore((s) => s.companies.find((c) => c.id === application?.companyId));
  return (
    <li className="flex items-start gap-3.5 py-3">
      <Checkbox className="mt-0.5" checked={task.completed} onCheckedChange={() => toggleTask(task)} aria-label={`Complete: ${task.title}`} />
      <div className="min-w-0 flex-1">
        <p className={cn('font-medium', task.completed && 'text-ink-muted line-through')}>{task.title}</p>
        <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-label text-ink-muted">
          <DueDate date={task.dueDate} done={task.completed} />
          {application && (
            <Link to={`/applications/${application.id}`} className="truncate underline-offset-4 hover:text-ink hover:underline">
              {application.title}{company && `, ${company.name}`}
            </Link>
          )}
        </p>
        {!compact && task.notes && <p className="mt-1.5 max-w-prose text-label whitespace-pre-line text-ink-soft">{task.notes}</p>}
      </div>
      {task.priority === 'high' && !task.completed && <Badge tone="red" className="max-sm:hidden">High</Badge>}
      <RowMenu label={`Actions for ${task.title}`}>
        <MenuItem icon={Pencil} onSelect={() => openOverlay('task', { task })}>Edit</MenuItem>
        {!task.completed && (
          <>
            <MenuSeparator />
            <MenuLabel>Reschedule</MenuLabel>
            {RESCHEDULE.map(([label, days]) => (
              <MenuItem key={label} icon={CalendarArrowUp} onSelect={() => rescheduleTask(task, shiftDays(todayKey(), days))}>{label}</MenuItem>
            ))}
          </>
        )}
        <MenuSeparator />
        <MenuItem icon={Trash2} danger onSelect={() => deleteRecord('tasks', task.id, 'Task deleted')}>Delete</MenuItem>
      </RowMenu>
    </li>
  );
}
