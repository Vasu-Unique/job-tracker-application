import { cn } from '@/utils/cn';
import { formatDate, relativeDay, todayKey } from '@/utils/dates';

/** Today and overdue dates wear the orange accent. It appears nowhere else. */
export function DueDate({ date, done, className }) {
  if (!date) return <span className={cn('text-ink-muted', className)}>No date</span>;
  const urgent = !done && date <= todayKey();
  return (
    <time dateTime={date} title={formatDate(date)} className={cn('whitespace-nowrap text-ink-soft', urgent && 'font-semibold text-now', className)}>
      {!done && date < todayKey() ? `Overdue, ${formatDate(date)}` : relativeDay(date)}
    </time>
  );
}
