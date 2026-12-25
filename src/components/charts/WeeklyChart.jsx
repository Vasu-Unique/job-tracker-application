import { Bar, BarChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { formatDate, shiftDays } from '@/utils/dates';
import { plural } from '@/utils/text';

const axis = { fill: 'var(--color-ink-muted)', fontSize: 12 };

function WeekTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const { week, count } = payload[0].payload;
  return (
    <div className="rounded-control border border-line bg-surface px-3 py-2 shadow-menu">
      <p className="font-semibold">{plural(count, 'application')}</p>
      <p className="text-label text-ink-muted">{formatDate(week)} to {formatDate(shiftDays(week, 6))}</p>
    </div>
  );
}

export function WeeklyChart({ data, goal }) {
  const top = Math.max(goal, ...data.map((d) => d.count)) + 1;
  return (
    <>
      <div aria-hidden className="h-56">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 12, right: 0, bottom: 0, left: -28 }} accessibilityLayer={false}>
            <CartesianGrid vertical={false} stroke="var(--color-line)" />
            <XAxis dataKey="week" tickFormatter={formatDate} tick={axis} tickLine={false} axisLine={false} minTickGap={12} />
            <YAxis domain={[0, top]} allowDecimals={false} tick={axis} tickLine={false} axisLine={false} />
            <Tooltip content={<WeekTooltip />} cursor={{ fill: 'var(--color-hover)' }} />
            <ReferenceLine y={goal} stroke="var(--color-ink-muted)" strokeDasharray="4 4" />
            <Bar dataKey="count" fill="var(--color-primary)" radius={[4, 4, 0, 0]} maxBarSize={28} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <table className="sr-only">
        <caption>Applications sent per week</caption>
        <thead><tr><th>Week starting</th><th>Applications</th></tr></thead>
        <tbody>{data.map((d) => <tr key={d.week}><td>{formatDate(d.week)}</td><td>{d.count}</td></tr>)}</tbody>
      </table>
    </>
  );
}
