import { ArrowRight, Briefcase, CalendarClock, Plus, Trophy, BellRing } from 'lucide-react';
import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useShallow } from 'zustand/react/shallow';
import { FunnelChart } from '@/components/charts/FunnelChart';
import { WeeklyChart } from '@/components/charts/WeeklyChart';
import { Avatar } from '@/components/common/Avatar';
import { EmptyState } from '@/components/common/EmptyState';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { ActivityIcon } from '@/features/activities/ActivityIcon';
import { StatusBadge } from '@/features/applications/StatusMenu';
import { TaskItem } from '@/features/followups/TaskItem';
import { DateTile } from '@/features/interviews/InterviewCard';
import { useApplicationRows } from '@/features/useOptions';
import { sortActivities } from '@/services/activityService';
import { dashboardStats, funnel, sortRows, weeklyApplications } from '@/services/applicationService';
import { sortTasks } from '@/services/taskService';
import { useJobStore } from '@/store/useJobStore';
import { openOverlay } from '@/store/useUiStore';
import { formatDate, formatTime, relativeDay, todayKey } from '@/utils/dates';
import { plural } from '@/utils/text';

const More = ({ to, children }) => (
  <Button variant="link" asChild className="text-label"><Link to={to}>{children}<ArrowRight /></Link></Button>
);

function Stats({ stats }) {
  const items = [
    { label: 'Total applications', value: stats.total, note: `${stats.active} still active`, icon: Briefcase, to: '/applications' },
    { label: 'Interviews', value: stats.interviews, note: `${stats.upcomingInterviews} coming up`, icon: CalendarClock, to: '/interviews' },
    { label: 'Offers', value: stats.offers, note: stats.offers ? 'Congratulations' : 'None yet', icon: Trophy, to: '/applications?status=offer' },
    { label: 'Follow-ups due', value: stats.due, note: stats.overdue ? `${stats.overdue} overdue` : 'Nothing overdue', icon: BellRing, to: '/tasks', urgent: stats.due > 0 },
  ];
  return (
    <ul className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
      {items.map(({ label, value, note, icon: Icon, to, urgent }) => (
        <li key={label}>
          <Link to={to} className="block h-full rounded-card border border-line bg-surface p-4 transition-shadow hover:shadow-lift sm:p-5">
            <span className="flex items-center justify-between gap-2 text-ink-soft">
              <span className="font-medium">{label}</span>
              <Icon aria-hidden className={urgent ? 'size-4.5 shrink-0 text-now' : 'size-4.5 shrink-0 text-ink-muted'} />
            </span>
            <span className="mt-3 block text-figure font-semibold tabular-nums">{value}</span>
            <span className={urgent ? 'mt-1 block text-label font-medium text-now' : 'mt-1 block text-label text-ink-muted'}>{note}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

const greeting = () => {
  const hour = new Date().getHours();
  return hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
};

export default function Dashboard() {
  const data = useJobStore(useShallow(({ applications, interviews, tasks, activities, companies }) => ({ applications, interviews, tasks, activities, companies })));
  const settings = useJobStore((s) => s.settings);
  const rows = useApplicationRows();
  const stats = useMemo(() => dashboardStats(data), [data]);
  const weeks = useMemo(() => weeklyApplications(data.applications), [data.applications]);
  const steps = useMemo(() => funnel(data.applications), [data.applications]);

  const today = todayKey();
  const followUps = sortTasks(data.tasks.filter((t) => !t.completed && t.dueDate)).slice(0, 5);
  const recent = sortRows(rows, 'updatedAt').slice(0, 5);
  const activities = sortActivities(data.activities).slice(0, 5);
  const interviews = data.interviews.filter((i) => i.outcome === 'pending' && i.date >= today).sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`)).slice(0, 4);
  const rowOf = (id) => rows.find((r) => r.id === id);
  const thisWeek = weeks.at(-1).count;
  const name = settings.name.trim().split(' ')[0];

  const header = (
    <div className="mb-6">
      <h1 className="text-page font-semibold">{greeting()}{name && `, ${name}`}</h1>
      <p className="mt-1 text-ink-muted">
        {!rows.length ? 'Your job search, organised.' : stats.due ? `${plural(stats.due, 'follow-up')} due today or earlier.` : "You're up to date on follow-ups."}
      </p>
    </div>
  );

  if (!rows.length) {
    return (
      <>
        {header}
        <Card><EmptyState icon={Briefcase} title="Start with your first application" description="Paste a job link and check the details. Your numbers, follow-ups and charts fill in from there." action={<Button variant="primary" asChild><Link to="/applications/new"><Plus />Add application</Link></Button>} className="py-20" /></Card>
      </>
    );
  }

  return (
    <>
      {header}
      <Stats stats={stats} />

      <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <Card>
          <CardHeader title="Application funnel" description="How far your applications have got" />
          <div className="p-5"><FunnelChart steps={steps} /></div>
        </Card>
        <Card>
          <CardHeader title="Weekly applications" description={`${thisWeek} of ${settings.weeklyGoal} this week. The dashed line is your goal.`} />
          <div className="p-5"><WeeklyChart data={weeks} goal={settings.weeklyGoal} /></div>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Card>
          <CardHeader title="Upcoming follow-ups" action={<More to="/tasks">All tasks</More>} />
          <div className="px-5 py-2">
            {followUps.length
              ? <ul className="divide-y divide-line">{followUps.map((t) => <TaskItem key={t.id} task={t} compact />)}</ul>
              : <EmptyState title="Nothing to follow up" description="Add a task to be reminded of the next step." action={<Button onClick={() => openOverlay('task')}>Add task</Button>} />}
          </div>
        </Card>
        <Card>
          <CardHeader title="Upcoming interviews" action={<More to="/interviews">All interviews</More>} />
          <div className="px-5 py-2">
            {!interviews.length && <EmptyState title="No interviews scheduled" description="New rounds show up here with their time and link." />}
            <ul className="divide-y divide-line">
              {interviews.map((i) => (
                <li key={i.id}>
                  <Link to={`/applications/${i.applicationId}?tab=interviews`} className="flex items-center gap-4 rounded-control py-3 hover:bg-subtle">
                    <DateTile date={i.date} />
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold">{i.round}</span>
                      <span className="block truncate text-label text-ink-muted">{rowOf(i.applicationId)?.companyName} · {[formatTime(i.time), i.mode].filter(Boolean).join(', ')}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Card>
          <CardHeader title="Recent applications" action={<More to="/applications">All applications</More>} />
          <ul className="divide-y divide-line px-5 py-2">
            {recent.map((r) => (
              <li key={r.id}>
                <Link to={`/applications/${r.id}`} className="flex items-center gap-3 rounded-control py-3 hover:bg-subtle">
                  <Avatar name={r.companyName} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{r.title}</span>
                    <span className="block truncate text-label text-ink-muted">{r.companyName}{r.dateApplied && ` · Applied ${formatDate(r.dateApplied)}`}</span>
                  </span>
                  <StatusBadge status={r.status} />
                </Link>
              </li>
            ))}
          </ul>
        </Card>
        <Card>
          <CardHeader title="Latest activity" action={<More to="/activities">All activity</More>} />
          <ul className="px-5 py-2">
            {activities.map((a) => (
              <li key={a.id} className="flex gap-3 py-3">
                <ActivityIcon type={a.type} />
                <div className="min-w-0">
                  <p className="truncate font-medium">{a.subject}</p>
                  <p className="truncate text-label text-ink-muted">{[data.companies.find((c) => c.id === a.companyId)?.name, relativeDay(a.date)].filter(Boolean).join(' · ')}</p>
                </div>
              </li>
            ))}
            {!activities.length && <EmptyState title="No activity yet" description="Emails, calls and messages you record appear here." />}
          </ul>
        </Card>
      </div>
    </>
  );
}
