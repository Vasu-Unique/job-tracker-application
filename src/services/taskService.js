import { todayKey } from '@/utils/dates';

const RANK = { high: 0, medium: 1, low: 2 };
export const sortTasks = (tasks) =>
  [...tasks].sort((a, b) =>
    (a.dueDate || '9999').localeCompare(b.dueDate || '9999') || RANK[a.priority] - RANK[b.priority]);

export function groupTasks(tasks, today = todayKey()) {
  const groups = { overdue: [], today: [], upcoming: [], unscheduled: [], completed: [] };
  for (const task of sortTasks(tasks)) {
    if (task.completed) groups.completed.push(task);
    else if (!task.dueDate) groups.unscheduled.push(task);
    else if (task.dueDate < today) groups.overdue.push(task);
    else if (task.dueDate === today) groups.today.push(task);
    else groups.upcoming.push(task);
  }
  groups.completed.sort((a, b) => (b.completedAt ?? '').localeCompare(a.completedAt ?? ''));
  return groups;
}
