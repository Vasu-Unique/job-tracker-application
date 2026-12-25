import { NavLink } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { confirmClearSample } from '@/features/settings/workspaceActions';
import { useJobStore } from '@/store/useJobStore';
import { cn } from '@/utils/cn';
import { todayKey } from '@/utils/dates';
import { NAVIGATION } from './navigation';

export const Logo = () => (
  <span className="flex items-center gap-2.5 text-section font-bold">
    <svg aria-hidden viewBox="0 0 32 32" className="size-7">
      <rect width="32" height="32" rx="9" className="fill-primary" />
      <path d="M9 11h14M9 16h10M9 21h6" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
    </svg>
    Trackly
  </span>
);

export function Sidebar({ onNavigate }) {
  const isSample = useJobStore((s) => s.settings.isSample);
  const today = todayKey();
  const due = useJobStore((s) => s.tasks.filter((t) => !t.completed && t.dueDate && t.dueDate <= today).length);

  return (
    <div className="flex h-full flex-col overflow-y-auto px-3 py-4">
      <div className="flex h-9 items-center px-3"><Logo /></div>
      <nav aria-label="Main" className="mt-6 flex-1 space-y-6">
        {NAVIGATION.map((group) => (
          <div key={group.label}>
            <p className="mb-1.5 px-3 text-label text-ink-muted">{group.label}</p>
            <ul className="space-y-0.5">
              {group.items.map(({ to, label, icon: Icon, end, badge }) => (
                <li key={to}>
                  <NavLink
                    to={to}
                    end={end}
                    onClick={onNavigate}
                    className={({ isActive }) => cn(
                      'flex h-10 items-center gap-3 rounded-control border border-transparent px-3 font-medium text-ink-soft transition-colors hover:bg-ink/5 hover:text-ink lg:h-9 [&_svg]:text-ink-muted',
                      isActive && 'border-line bg-surface font-semibold text-ink shadow-control hover:bg-surface [&_svg]:text-primary',
                    )}
                  >
                    <Icon aria-hidden className="size-4.5" />
                    <span className="flex-1">{label}</span>
                    {badge === 'due' && due > 0 && (
                      <span className="rounded-full bg-now-soft px-2 py-0.5 text-xs font-semibold text-now">
                        {due}<span className="sr-only"> due</span>
                      </span>
                    )}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
      {isSample && (
        <div className="mt-6 rounded-card border border-line bg-surface p-4">
          <p className="font-semibold">You're viewing sample data</p>
          <p className="mt-1 text-label text-ink-muted">Look around, then clear it to track your own job search.</p>
          <Button size="sm" className="mt-3 w-full" onClick={() => { onNavigate?.(); confirmClearSample(); }}>Start with my own data</Button>
        </div>
      )}
    </div>
  );
}
