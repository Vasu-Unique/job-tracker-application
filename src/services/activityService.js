import { ACTIVITY_TYPES, INTERVIEW_OUTCOMES, STATUS, labelOf } from '@/data/constants';
import { daysFromToday, toDateKey } from '@/utils/dates';

const newestFirst = (a, b) => b.date.localeCompare(a.date) || (b.createdAt ?? '').localeCompare(a.createdAt ?? '');
export const sortActivities = (activities) => [...activities].sort(newestFirst);

export function groupByDate(items) {
  const groups = new Map();
  for (const item of items) groups.set(item.date, [...(groups.get(item.date) ?? []), item]);
  return [...groups].map(([date, entries]) => ({ date, entries }));
}

/** Everything that happened on one application, newest first. */
export function buildTimeline(application, { activities, interviews, tasks }) {
  const mine = (r) => r.applicationId === application.id;
  const localDay = (iso) => toDateKey(new Date(iso));
  return [
    ...application.statusHistory.map((h, i) => ({
      id: `status-${i}`,
      kind: 'status',
      date: localDay(h.at),
      createdAt: h.at,
      title: h.from ? `Moved to ${STATUS[h.to]?.label ?? h.to}` : 'Added to Trackly',
      detail: h.from ? `From ${STATUS[h.from]?.label ?? h.from}` : '',
    })),
    ...activities.filter(mine).map((a) => ({
      id: a.id, kind: a.type, date: a.date, createdAt: a.createdAt,
      title: a.subject, detail: a.notes, meta: labelOf(ACTIVITY_TYPES, a.type),
    })),
    ...interviews.filter((i) => mine(i) && daysFromToday(i.date) <= 0).map((i) => ({
      id: i.id, kind: 'interview', date: i.date, createdAt: i.createdAt,
      title: i.round, detail: labelOf(INTERVIEW_OUTCOMES, i.outcome), meta: 'Interview',
    })),
    ...tasks.filter((t) => mine(t) && t.completed && t.completedAt).map((t) => ({
      id: t.id, kind: 'task', date: localDay(t.completedAt), createdAt: t.completedAt,
      title: t.title, detail: '', meta: 'Task completed',
    })),
  ].sort(newestFirst);
}
