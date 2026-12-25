import { addMonths, eachDayOfInterval, endOfMonth, endOfWeek, format, isSameMonth, parseISO, startOfMonth, startOfWeek } from 'date-fns';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { cn } from '@/utils/cn';
import { formatLongDate, toDateKey, todayKey } from '@/utils/dates';
import { plural } from '@/utils/text';

const WEEK = { weekStartsOn: 1 };

/**
 * Month grid. `events` maps a date to [{ id, title, kind, urgent }].
 * Large cells list events; the compact version shows dots only.
 */
export function MonthCalendar({ month, onMonthChange, selected, onSelect, events, compact }) {
  const first = parseISO(`${month}-01`);
  const days = eachDayOfInterval({ start: startOfWeek(first, WEEK), end: endOfWeek(endOfMonth(first), WEEK) }).map(toDateKey);
  const today = todayKey();
  const move = (step) => onMonthChange(format(addMonths(first, step), 'yyyy-MM'));

  return (
    <div>
      <div className="mb-4 flex items-center gap-1.5">
        <h2 aria-live="polite" className="flex-1 text-section font-semibold">{format(first, 'MMMM yyyy')}</h2>
        {month !== today.slice(0, 7) && <Button size="sm" onClick={() => { onMonthChange(today.slice(0, 7)); onSelect(today); }}>Today</Button>}
        <Button size="icon-sm" variant="ghost" aria-label="Previous month" onClick={() => move(-1)}><ChevronLeft /></Button>
        <Button size="icon-sm" variant="ghost" aria-label="Next month" onClick={() => move(1)}><ChevronRight /></Button>
      </div>
      <div aria-hidden className="grid grid-cols-7 pb-2 text-center text-label text-ink-muted">
        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => <span key={d}>{d}</span>)}
      </div>
      <div className={cn('grid grid-cols-7', !compact && 'overflow-hidden rounded-card border border-line bg-line gap-px')}>
        {days.map((day) => {
          const items = events.get(day) ?? [];
          const isToday = day === today;
          return (
            <button
              key={day}
              type="button"
              aria-pressed={day === selected}
              aria-current={isToday ? 'date' : undefined}
              aria-label={`${formatLongDate(day)}, ${items.length ? plural(items.length, 'item') : 'nothing planned'}`}
              onClick={() => onSelect(day)}
              className={cn(
                'group flex min-w-0 flex-col items-center focus-visible:z-1 focus-visible:-outline-offset-2',
                compact ? 'gap-0.5 rounded-control py-1' : 'min-h-14 gap-1 bg-surface p-1.5 transition-colors hover:bg-subtle sm:min-h-28 sm:items-stretch sm:p-2',
                !compact && day === selected && 'bg-primary-wash hover:bg-primary-wash',
              )}
            >
              <span className={cn(
                'flex size-7 items-center justify-center rounded-control text-label font-medium tabular-nums group-hover:bg-hover',
                !isSameMonth(parseISO(day), first) && 'text-ink-muted/70',
                day === selected && 'bg-primary-soft font-semibold text-primary group-hover:bg-primary-soft',
                isToday && 'rounded-full bg-now font-semibold text-white group-hover:bg-now',
              )}
              >
                {Number(day.slice(8))}
              </span>
              <span className={cn('flex h-1.5 gap-0.5', !compact && 'sm:hidden')}>
                {items.slice(0, 3).map((e) => <span key={e.id} className={cn('size-1.5 rounded-full', e.kind === 'interview' ? 'bg-teal' : e.urgent ? 'bg-now' : 'bg-primary')} />)}
              </span>
              {!compact && (
                <span className="hidden space-y-1 text-left sm:block">
                  {items.slice(0, 2).map((e) => (
                    <span key={e.id} className={cn('block truncate rounded-chip px-1.5 py-0.5 text-xs font-medium', e.kind === 'interview' ? 'bg-teal-soft text-teal' : e.urgent ? 'bg-now-soft text-now' : 'bg-primary-soft text-primary')}>{e.title}</span>
                  ))}
                  {items.length > 2 && <span className="block px-1.5 text-xs text-ink-muted">{items.length - 2} more</span>}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
