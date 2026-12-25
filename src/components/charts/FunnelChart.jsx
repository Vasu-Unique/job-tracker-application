/** Horizontal bars. Each step counts applications that reached it or went past it. */
export function FunnelChart({ steps }) {
  const max = Math.max(1, steps[0]?.count ?? 0);
  return (
    <ol className="space-y-4">
      {steps.map(({ value, label, count }) => {
        const share = Math.round((count / max) * 100);
        return (
          <li key={value} className="group">
            <div className="mb-1.5 flex items-baseline justify-between gap-3">
              <span className="text-ink-soft">{label}</span>
              <span className="tabular-nums">
                <span className="mr-2 text-label text-ink-muted">{share}%</span>
                <span className="font-semibold">{count}</span>
              </span>
            </div>
            <div aria-hidden className="h-2 rounded-full bg-hover">
              <div className="h-full rounded-full bg-primary transition-[width] group-hover:bg-primary-hover" style={{ width: `${share}%` }} />
            </div>
          </li>
        );
      })}
    </ol>
  );
}
