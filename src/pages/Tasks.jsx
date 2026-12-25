import { CalendarDays, ListChecks, Plus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { PageHeader } from '@/components/common/PageHeader';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Segmented } from '@/components/ui/Tabs';
import { MonthCalendar } from '@/features/followups/MonthCalendar';
import { TaskGroup } from '@/features/followups/TaskGroup';
import { TaskItem } from '@/features/followups/TaskItem';
import { DateTile } from '@/features/interviews/InterviewCard';
import { groupTasks } from '@/services/taskService';
import { useJobStore } from '@/store/useJobStore';
import { openOverlay } from '@/store/useUiStore';
import { formatLongDate, formatTime, shiftDays, todayKey } from '@/utils/dates';

const VIEWS = [{ value: 'list', label: 'List', icon: ListChecks }, { value: 'calendar', label: 'Calendar', icon: CalendarDays }];

/** Tasks and interviews by date, for the calendar. */
function buildEvents(tasks, interviews) {
  const events = new Map();
  const put = (date, event) => events.set(date, [...(events.get(date) ?? []), event]);
  interviews.filter((i) => i.outcome !== 'cancelled').forEach((i) => put(i.date, { id: i.id, kind: 'interview', title: i.round, interview: i }));
  tasks.filter((t) => !t.completed && t.dueDate).forEach((t) => put(t.dueDate, { id: t.id, kind: 'task', title: t.title, task: t, urgent: t.dueDate <= todayKey() }));
  return events;
}

export default function Tasks() {
  const tasks = useJobStore((s) => s.tasks);
  const interviews = useJobStore((s) => s.interviews);
  const applications = useJobStore((s) => s.applications);
  const [view, setView] = useState('list');
  const [selected, setSelected] = useState(todayKey);
  const [month, setMonth] = useState(() => todayKey().slice(0, 7));
  const events = useMemo(() => buildEvents(tasks, interviews), [tasks, interviews]);
  const groups = groupTasks(tasks);
  const dayEvents = events.get(selected) ?? [];
  const calendar = { month, onMonthChange: setMonth, selected, events };

  return (
    <>
      <PageHeader title="Follow-ups & Tasks" description="What needs doing, so no recruiter conversation goes quiet.">
        <Segmented label="View" value={view} onChange={setView} options={VIEWS} />
        <Button variant="primary" onClick={() => openOverlay('task', { defaults: { dueDate: view === 'calendar' ? selected : todayKey() } })}><Plus />Add task</Button>
      </PageHeader>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
        {view === 'list' ? (
          <div className="min-w-0 space-y-4">
            {groups.overdue.length > 0 && <TaskGroup title="Overdue" tasks={groups.overdue} urgent />}
            <TaskGroup title="Today" tasks={groups.today} urgent addDate={todayKey()} emptyText="Nothing due today." />
            <TaskGroup title="Upcoming" tasks={groups.upcoming} addDate={shiftDays(todayKey(), 1)} emptyText="Nothing scheduled ahead." />
            {groups.unscheduled.length > 0 && <TaskGroup title="No date" tasks={groups.unscheduled} />}
            <TaskGroup title="Completed" tasks={groups.completed} defaultOpen={false} emptyText="Finished tasks appear here." />
          </div>
        ) : (
          <Card className="min-w-0 p-3 sm:p-5">
            <MonthCalendar {...calendar} onSelect={(day) => { setSelected(day); setMonth(day.slice(0, 7)); }} />
          </Card>
        )}

        <aside aria-label="Selected day" className="space-y-4">
          {view === 'list' && (
            <Card className="p-4 max-xl:hidden">
              <MonthCalendar {...calendar} compact onSelect={(day) => { setSelected(day); setMonth(day.slice(0, 7)); }} />
            </Card>
          )}
          <Card className={view === 'list' ? 'p-5 max-xl:hidden' : 'p-5'}>
            <h2 className="font-semibold">{formatLongDate(selected)}</h2>
            {!dayEvents.length && <p className="mt-2 text-ink-muted">Nothing planned.</p>}
            <ul className="mt-2 divide-y divide-line">
              {dayEvents.map((e) => (e.task ? <TaskItem key={e.id} task={e.task} compact /> : (
                <li key={e.id} className="py-3">
                  <button type="button" onClick={() => openOverlay('interview', { interview: e.interview })} className="flex w-full items-center gap-3 rounded-control text-left">
                    <DateTile date={e.interview.date} />
                    <span className="min-w-0">
                      <span className="block font-medium">{e.title}</span>
                      <span className="block text-label text-ink-muted">{[formatTime(e.interview.time), applications.find((a) => a.id === e.interview.applicationId)?.title].filter(Boolean).join(' · ')}</span>
                    </span>
                  </button>
                </li>
              )))}
            </ul>
            <Button size="sm" variant="soft" className="mt-3" onClick={() => openOverlay('task', { defaults: { dueDate: selected } })}><Plus />Add task on this day</Button>
          </Card>
        </aside>
      </div>
    </>
  );
}
